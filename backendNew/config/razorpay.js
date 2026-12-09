import Razorpay from "razorpay";
import { customAlphabet } from "nanoid";

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_SECRET;

const PLACEHOLDER_IDS = new Set([
  "",
  "your_razorpay_key_id",
  "your_razorpay_secret",
]);

const receiptSuffix = customAlphabet("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 12);

/** Razorpay `receipt` field — max 40 characters. */
export function razorpayReceiptId(prefix = "rcpt") {
  const base = `${prefix}_${receiptSuffix()}`;
  return base.slice(0, 40);
}

export function isRazorpayConfigured() {
  const id = (KEY_ID || "").trim();
  const secret = (KEY_SECRET || "").trim();
  if (!id || !secret) return false;
  if (PLACEHOLDER_IDS.has(id) || PLACEHOLDER_IDS.has(secret)) return false;
  return true;
}

export function getRazorpayPublicKeyId() {
  return isRazorpayConfigured() ? (KEY_ID || "").trim() : null;
}

let _razorpay = null;

export const getRazorpay = () => {
  if (!_razorpay) {
    if (!isRazorpayConfigured()) {
      console.warn(
        "⚠️  Razorpay disabled — set RAZORPAY_KEY_ID and RAZORPAY_SECRET in .env (Dashboard → API Keys)"
      );
      return null;
    }
    _razorpay = new Razorpay({
      key_id: KEY_ID.trim(),
      key_secret: KEY_SECRET.trim(),
    });
  }
  return _razorpay;
};

export const razorpay = new Proxy(
  {},
  {
    get(_target, prop) {
      const instance = getRazorpay();
      if (!instance) {
        throw new Error(
          "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_SECRET in .env"
        );
      }
      return instance[prop];
    },
  }
);