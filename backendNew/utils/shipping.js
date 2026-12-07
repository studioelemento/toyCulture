export const FREE_SHIPPING_THRESHOLD = 2000;
export const BASE_DELIVERY_FEE = 99;

export const DEFAULT_WEIGHT_TIERS = [
  { max_kg: 0.5, fee: 49 },
  { max_kg: 1, fee: 79 },
  { max_kg: 2, fee: 99 },
  { max_kg: 999, fee: 149 },
];

export function normalizePincode(pin) {
  return String(pin || "").replace(/\D/g, "").slice(0, 6);
}

export function isValidPincodeFormat(pin) {
  const normalized = normalizePincode(pin);
  return /^[1-9]\d{5}$/.test(normalized);
}

export function normalizeWeightTiers(tiers) {
  if (!Array.isArray(tiers) || tiers.length === 0) {
    return DEFAULT_WEIGHT_TIERS.map((t) => ({ ...t }));
  }

  return tiers
    .map((t) => ({
      max_kg: Number(t.max_kg) || 0,
      fee: Math.max(0, Number(t.fee) || 0),
    }))
    .filter((t) => t.max_kg > 0)
    .sort((a, b) => a.max_kg - b.max_kg);
}

export function feeFromWeightTiers(totalWeightKg, tiers = DEFAULT_WEIGHT_TIERS) {
  const weight = Math.max(0, Number(totalWeightKg) || 0);
  const normalized = normalizeWeightTiers(tiers);
  const match = normalized.find((t) => weight <= t.max_kg);
  if (match) return match.fee;
  return normalized[normalized.length - 1]?.fee || 0;
}

/**
 * Calculate delivery fee from ShippingSettings (+ cart weight for WEIGHT_BASED).
 * Backward compatible: calculateDeliveryFee(subtotal, extraFee) still works.
 */
export function calculateDeliveryFee(subtotalOrOpts, extraFeeOrWeight = 0, maybeSettings) {
  // Legacy: calculateDeliveryFee(subtotal, extraFee)
  if (typeof subtotalOrOpts === "number" || subtotalOrOpts == null) {
    const sub = Number(subtotalOrOpts) || 0;
    const base =
      sub >= FREE_SHIPPING_THRESHOLD || sub === 0 ? 0 : BASE_DELIVERY_FEE;
    return base + (Number(extraFeeOrWeight) || 0);
  }

  const opts = subtotalOrOpts || {};
  const subtotal = Number(opts.subtotal) || 0;
  const totalWeightKg = Number(opts.totalWeightKg) || 0;
  const settings = opts.settings || maybeSettings || null;

  if (!settings) {
    const base =
      subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : BASE_DELIVERY_FEE;
    return base;
  }

  const threshold = Number(settings.free_shipping_threshold);
  const freeOver =
    Number.isFinite(threshold) && threshold > 0 ? threshold : FREE_SHIPPING_THRESHOLD;

  if (subtotal === 0) return 0;
  if (subtotal >= freeOver) return 0;

  if (settings.active_method === "WEIGHT_BASED") {
    return feeFromWeightTiers(totalWeightKg, settings.weight_tiers);
  }

  return Math.max(0, Number(settings.flat_fee) || 0);
}

/** Add per-pincode surcharge from admin pincode rules (remote areas). */
export function withPincodeExtraFee(deliveryFee, extraDeliveryFee = 0) {
  const base = Math.max(0, Number(deliveryFee) || 0);
  const extra = Math.max(0, Number(extraDeliveryFee) || 0);
  return base + extra;
}

export function sumCartWeightKg(items = []) {
  return items.reduce((sum, item) => {
    const qty = Number(item.quantity ?? item.qty) || 1;
    const weight = Number(item.weight_kg ?? item.weightKg ?? 0.5) || 0.5;
    return sum + weight * qty;
  }, 0);
}
