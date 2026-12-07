import { getShippingSettingsService } from "../admin/shipping.service.js";
import {
  calculateDeliveryFee,
  sumCartWeightKg,
} from "../../utils/shipping.js";

export async function quoteDeliveryFee({ subtotal = 0, items = [], totalWeightKg } = {}) {
  const settings = await getShippingSettingsService();
  const weight =
    totalWeightKg != null
      ? Number(totalWeightKg) || 0
      : sumCartWeightKg(items);

  const delivery_fee = calculateDeliveryFee({
    subtotal: Number(subtotal) || 0,
    totalWeightKg: weight,
    settings,
  });

  return {
    delivery_fee,
    total_weight_kg: weight,
    active_method: settings.active_method,
    flat_fee: settings.flat_fee,
    free_shipping_threshold: settings.free_shipping_threshold,
    weight_tiers: settings.weight_tiers,
  };
}
