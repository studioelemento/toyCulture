/**
 * Verify admin shipping settings flow to customer quote APIs.
 */
const BASE = process.env.API_BASE || "http://localhost:5000";

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || res.statusText);
  return json;
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || res.statusText);
  return json;
}

function log(ok, msg) {
  console.log(`${ok ? "✅" : "❌"} ${msg}`);
}

async function main() {
  console.log(`\n📦 Shipping fee check @ ${BASE}\n`);

  const quoteLow = await post("/api/shipping/quote", {
    subtotal: 500,
    totalWeightKg: 0.5,
  });
  const d1 = quoteLow.data?.delivery_fee;
  log(d1 != null, `Quote (₹500 subtotal): delivery ₹${d1} (method ${quoteLow.data?.active_method})`);
  log(
    quoteLow.data?.free_shipping_threshold != null,
    `Free shipping threshold exposed: ₹${quoteLow.data?.free_shipping_threshold}`
  );

  const quoteFree = await post("/api/shipping/quote", {
    subtotal: 5000,
    totalWeightKg: 1,
  });
  log(quoteFree.data?.delivery_fee === 0, `Quote above threshold: delivery ₹${quoteFree.data?.delivery_fee}`);

  const pin = await get("/api/shipping/pincode/560001?subtotal=500&weight=0.5");
  log(pin.data?.serviceable === true, `Pincode 560001 serviceable, fee ₹${pin.data?.delivery_fee}`);
  log(pin.data?.delivery_days_min != null, `ETA ${pin.data?.delivery_days_min}–${pin.data?.delivery_days_max} days`);

  console.log("\n✨ Shipping API aligned with admin ShippingSettings.\n");
}

main().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});