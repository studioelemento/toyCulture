/**
 * Storefront customer journey (API): login, order history, tracking fields, isolation.
 * Run with API up: node scripts/e2e-storefront-customer.mjs
 */
const BASE = process.env.API_BASE || "http://localhost:5000";

async function req(path, { method = "GET", body, token, expectFail } = {}) {
  const headers = { Accept: "application/json", "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let json = {};
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  if (expectFail) {
    if (res.ok) throw new Error(`Expected failure for ${path}`);
    return { status: res.status, json };
  }

  if (!res.ok) {
    throw new Error(`${method} ${path} → ${res.status}: ${json.message || res.statusText}`);
  }
  return json;
}

function log(step, ok, detail = "") {
  console.log(`${ok ? "✅" : "❌"} ${step}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  console.log(`\n🛒 Storefront customer check @ ${BASE}\n`);

  // --- Login ---
  const badLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "customer@toyculture.com", password: "wrong" },
    expectFail: true,
  });
  log("Wrong password rejected", badLogin.status === 400 || badLogin.status === 401);

  const login = await req("/api/auth/login", {
    method: "POST",
    body: { email: "customer@toyculture.com", password: "Customer@123" },
  });
  const token = login.token;
  log("Customer login", Boolean(token), login.data?.email);

  // --- Order history ---
  const list = await req("/api/order?limit=50", { token });
  const orders = Array.isArray(list.data) ? list.data : [];
  log("Order history loaded", orders.length > 0, `${orders.length} order(s)`);

  const sorted = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const newest = sorted[0];
  const oldest = sorted[sorted.length - 1];
  log("Newest order in list", Boolean(newest?.order_number), newest?.order_number);
  if (orders.length > 1) {
    log("Older orders still visible", Boolean(oldest?.id), oldest?.order_number);
  } else {
    log("Older orders (skipped)", true, "only one order in DB");
  }

  // --- Single order + tracking ---
  const detail = await req(`/api/order/${newest.id}`, { token });
  const o = detail.data;
  log("Order detail by UUID", o?.id === newest.id, o?.order_number);
  log("Status on detail", Boolean(o?.status), o?.status);
  log(
    "Tracking fields (when shipped)",
    o?.status === "SHIPPED" || o?.status === "DELIVERED" ? Boolean(o?.tracking_number) : true,
    o?.tracking_number ? `${o.carrier} ${o.tracking_number}` : "n/a or not shipped yet"
  );
  log(
    "Status history in API",
    Array.isArray(o?.status_history) && o.status_history.length > 0,
    `${o?.status_history?.length || 0} entries`
  );
  log("Line items on detail", (o?.items?.length || 0) > 0, `${o?.items?.length} item(s)`);
  log("Shipping address on detail", Boolean(o?.shipping_address?.pincode), o?.shipping_address?.pincode);

  // --- Security: no token ---
  await req(`/api/order`, { expectFail: true });
  log("Order list blocked without login", true);

  await req(`/api/order/${newest.id}`, { expectFail: true });
  log("Order detail blocked without login", true);

  // --- Security: customer cannot read another user's order (random uuid) ---
  const fakeId = "00000000-0000-0000-0000-000000000099";
  const notFound = await req(`/api/order/${fakeId}`, { token, expectFail: true });
  log("Unknown order id → not found", notFound.status === 404);

  console.log(`
📋 Shop UI mapping (manual check in browser):
   • Login: http://localhost:5173/login or cart → auth drawer
   • My Orders: /account/orders (ProtectedRoute)
   • Order detail + tracking: /account/orders/<uuid>
   • Checkout requires login (redirects from /checkout if guest)

⚠️  UI notes:
   • Tracking shows carrier + number (copy/alert), not courier website deep-link
   • Timeline is simplified (Ordered → Shipped → Out for delivery → Delivered); no auto-refresh polling
   • status_history is stored in DB but not shown as a full timeline in the shop UI yet
`);
  console.log("✨ Storefront API customer checks complete.\n");
}

main().catch((e) => {
  console.error("\n❌ Failed:", e.message);
  process.exit(1);
});