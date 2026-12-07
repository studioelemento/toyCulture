import { prisma } from "../../config/prisma.js";
import ErrorWithStatus from "../../config/ErrorWithStatus.js";
import { HTTP_RES } from "../../utils/CONSTANTS.js";
import {
  DEFAULT_WEIGHT_TIERS,
  normalizeWeightTiers,
} from "../../utils/shipping.js";

const DEFAULT_SETTINGS_ID = "default";

export async function ensureShippingSettings() {
  const existing = await prisma.shippingSettings.findUnique({
    where: { id: DEFAULT_SETTINGS_ID },
  });
  if (existing) return existing;

  return prisma.shippingSettings.create({
    data: {
      id: DEFAULT_SETTINGS_ID,
      active_method: "FLAT_RATE",
      flat_fee: 99,
      free_shipping_threshold: 2000,
      weight_tiers: DEFAULT_WEIGHT_TIERS,
      is_active: true,
    },
  });
}

export async function getShippingSettingsService() {
  return ensureShippingSettings();
}

export async function updateShippingSettingsService(data = {}) {
  await ensureShippingSettings();

  const payload = {};

  if (data.active_method !== undefined) {
    const method = String(data.active_method).toUpperCase();
    if (method !== "FLAT_RATE" && method !== "WEIGHT_BASED") {
      throw new ErrorWithStatus(
        "active_method must be FLAT_RATE or WEIGHT_BASED",
        HTTP_RES.BAD_REQUEST
      );
    }
    payload.active_method = method;
  }

  if (data.flat_fee !== undefined) {
    const fee = Number(data.flat_fee);
    if (!Number.isFinite(fee) || fee < 0) {
      throw new ErrorWithStatus("flat_fee must be a non-negative number", HTTP_RES.BAD_REQUEST);
    }
    payload.flat_fee = fee;
  }

  if (data.free_shipping_threshold !== undefined) {
    const threshold = Number(data.free_shipping_threshold);
    if (!Number.isFinite(threshold) || threshold < 0) {
      throw new ErrorWithStatus(
        "free_shipping_threshold must be a non-negative number",
        HTTP_RES.BAD_REQUEST
      );
    }
    payload.free_shipping_threshold = threshold;
  }

  if (data.weight_tiers !== undefined) {
    payload.weight_tiers = normalizeWeightTiers(data.weight_tiers);
  }

  if (data.is_active !== undefined) {
    payload.is_active = Boolean(data.is_active);
  }

  return prisma.shippingSettings.update({
    where: { id: DEFAULT_SETTINGS_ID },
    data: payload,
  });
}
