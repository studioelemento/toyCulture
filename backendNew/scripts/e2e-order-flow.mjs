/**
 * Smoke test: admin login, customer COD order, admin status + shipment.
 * Run with API up: node scripts/e2e-order-flow.mjs
 */
const BASE = process.env.API_BASE || "http://localhost:5000";

async function req(path, { method = "GET", body, token } = {}) {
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

  if (!res.ok) {
    const msg = json.message || json.error || res.statusText;
    throw new Error(`${method} ${path} → ${res.status}: ${msg}`);
  }
  return json;
}

function log(step, ok, detail = "") {
  console.log(`${ok ? "✅" : "❌"} ${step}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  console.log(`\n🧪 E2E order flow @ ${BASE}\n`);

  const health = await req("/health");
  log("Health", health.status === "ok" && health.db === "mysql", `db=${health.db}`);

  const adminLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "admin@toyculture.com", password: "Admin@123" },
  });
  const adminToken = adminLogin.token;
  log("Admin login", Boolean(adminToken), adminLogin.data?.email);

  const customerLogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "customer@toyculture.com", password: "Customer@123" },
  });
  const customerToken = customerLogin.token;
  log("Customer login", Boolean(customerToken), customerLogin.data?.email);

  const products = await req("/api/v1/products?limit=1");
  const product = products.data?.products?.[0] || products.data?.[0] || products.products?.[0];
  if (!product?.id) throw new Error("No products in DB — run npm run seed");
  log("Product for order", true, product.name);

  const placed = await req("/api/order", {
    method: "POST",
    token: customerToken,
    body: {
      payment_method: "COD",
      order_items: [{ product_id: product.id, quantity: 1 }],
      shipping_address: {
        pincode: "560001",
        city: "Bengaluru",
        state: "Karnataka",
        address: "Test Address Line",
        phone: "+91 9876543210",
        name: "John Doe",
      },
    },
  });

  const order = placed.data;
  const orderId = order?.id;
  const orderNum = order?.order_number;
  log("Customer placed COD order", Boolean(orderId), orderNum);

  await req(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "CONFIRMED" },
  });
  log("Admin → CONFIRMED", true);

  await req(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "PACKED" },
  });
  log("Admin → PACKED", true);

  const shipped = await req(`/api/admin/orders/${orderId}/shipment`, {
    method: "PATCH",
    token: adminToken,
    body: {
      carrier: "BlueDart",
      tracking_number: `TEST-${Date.now()}`,
      mark_shipped: true,
    },
  });
  log("Admin dispatch (SHIPPED + tracking)", shipped.data?.status === "SHIPPED", shipped.data?.tracking_number);

  await req(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH",
    token: adminToken,
    body: { status: "DELIVERED" },
  });
  log("Admin → DELIVERED", true);

  const final = await req(`/api/admin/orders/${orderId}`, { token: adminToken });
  log(
    "Final order state",
    final.data?.status === "DELIVERED" && final.data?.payment_status === "PAID",
    `${final.data?.status} / pay ${final.data?.payment_status}`
  );

  console.log("\n✨ E2E complete. Open admin Orders and customer My Orders to verify UI.\n");
}

main().catch((e) => {
  console.error("\n❌ E2E failed:", e.message);
  console.error("   Ensure: npm run dev (API), MySQL up, npm run seed\n");
  process.exit(1);
});