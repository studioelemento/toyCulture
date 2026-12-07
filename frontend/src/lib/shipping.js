import { api } from './apiClient';

export const FREE_SHIPPING_THRESHOLD = 2000;
export const BASE_DELIVERY_FEE = 99;

export function resolveFreeShippingThreshold(meta) {
  const n = Number(meta?.free_shipping_threshold);
  return Number.isFinite(n) && n > 0 ? n : FREE_SHIPPING_THRESHOLD;
}

export function shippingFeeTooltip(meta) {
  const threshold = resolveFreeShippingThreshold(meta);
  return `Free delivery on orders over ₹${threshold.toLocaleString('en-IN')}`;
}

export function sumCartWeightKg(cart = []) {
  return cart.reduce((sum, item) => {
    const p = item.product || item;
    const qty = Number(item.quantity) || 1;
    const weight = Number(p.weight_kg ?? p.weightKg ?? 0.5) || 0.5;
    return sum + weight * qty;
  }, 0);
}

export function estimateDeliveryFee(subtotal, extraFee = 0) {
  const sub = Number(subtotal) || 0;
  const base =
    sub >= FREE_SHIPPING_THRESHOLD || sub === 0 ? 0 : BASE_DELIVERY_FEE;
  return base + (Number(extraFee) || 0);
}

export async function fetchShippingQuote({
  subtotal = 0,
  totalWeightKg = 0,
  pincode,
  items = [],
} = {}) {
  const body = {
    subtotal: Number(subtotal) || 0,
    totalWeightKg: Number(totalWeightKg) || 0,
    items,
  };
  if (pincode) body.pincode = pincode;

  const data = await api.post('/api/shipping/quote', body);
  return data.data;
}

export async function fetchPincodeDelivery(pin, subtotal = 0, totalWeightKg = 0) {
  const normalized = String(pin || '').replace(/\D/g, '').slice(0, 6);
  if (normalized.length !== 6) {
    return { serviceable: false, message: 'Enter a valid 6-digit pincode' };
  }
  const data = await api.get(
    `/api/shipping/pincode/${normalized}?subtotal=${Number(subtotal) || 0}&weight=${Number(totalWeightKg) || 0}`
  );
  return data.data;
}
