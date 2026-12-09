import "../utils/env.js";
import { getRazorpay, isRazorpayConfigured } from "../config/razorpay.js";

if (!isRazorpayConfigured()) {
  console.error("Razorpay: NOT configured (missing or placeholder RAZORPAY_KEY_ID / RAZORPAY_SECRET)");
  process.exit(1);
}

const client = getRazorpay();
try {
  const order = await client.orders.create({
    amount: 10000,
    currency: "INR",
    receipt: `chk_${Date.now()}`.slice(0, 40),
  });
  console.log("Razorpay: OK — test order", order.id);
} catch (e) {
  console.error("Razorpay: FAILED —", e.error?.description || e.message);
  process.exit(1);
}