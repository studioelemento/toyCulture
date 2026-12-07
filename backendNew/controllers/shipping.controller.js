import { getPincodeServiceability } from "../services/shipping/pincode.service.js";
import { quoteDeliveryFee } from "../services/shipping/fee.service.js";
import {
  isValidPincodeFormat,
  normalizePincode,
  withPincodeExtraFee,
} from "../utils/shipping.js";

export async function checkPincodeController(req, res, next) {
  try {
    const pin = req.params.pincode || req.query.pin;
    const subtotal = Number(req.query.subtotal) || 0;
    const totalWeightKg = Number(req.query.weight) || Number(req.query.totalWeightKg) || 0;

    const info = await getPincodeServiceability(pin);
    let quote = null;
    if (info.serviceable) {
      quote = await quoteDeliveryFee({ subtotal, totalWeightKg });
    }

    const baseFee = quote?.delivery_fee ?? null;
    const delivery_fee =
      baseFee != null && info.serviceable
        ? withPincodeExtraFee(baseFee, info.extra_delivery_fee)
        : baseFee;

    return res.status(200).json({
      success: true,
      data: {
        ...info,
        delivery_fee,
        delivery_fee_base: baseFee,
        free_shipping_threshold: quote?.free_shipping_threshold ?? null,
        base_delivery_fee: quote?.flat_fee ?? null,
        active_method: quote?.active_method ?? null,
        total_weight_kg: quote?.total_weight_kg ?? totalWeightKg,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function quoteShippingController(req, res, next) {
  try {
    const subtotal = Number(req.body?.subtotal ?? req.query.subtotal) || 0;
    const totalWeightKg =
      Number(req.body?.totalWeightKg ?? req.query.weight ?? req.query.totalWeightKg) || 0;
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const pin = req.body?.pincode || req.query.pin || req.query.pincode;

    let pinInfo = null;
    if (pin) {
      pinInfo = await getPincodeServiceability(pin);
      if (!pinInfo.serviceable) {
        return res.status(200).json({
          success: true,
          data: {
            serviceable: false,
            pincode: normalizePincode(pin),
            message: pinInfo.message,
            delivery_fee: null,
          },
        });
      }
    } else if (req.query.requirePin === "true") {
      return res.status(400).json({
        success: false,
        message: "Pincode is required",
      });
    }

    const quote = await quoteDeliveryFee({ subtotal, items, totalWeightKg });
    const extra = pinInfo?.extra_delivery_fee ?? 0;
    const delivery_fee = withPincodeExtraFee(quote.delivery_fee, extra);

    return res.status(200).json({
      success: true,
      data: {
        serviceable: pinInfo ? pinInfo.serviceable : true,
        pincode: pin ? normalizePincode(pin) : null,
        cod_allowed: pinInfo?.cod_allowed ?? true,
        valid_pincode: pin ? isValidPincodeFormat(pin) : null,
        ...quote,
        delivery_fee,
        delivery_fee_base: quote.delivery_fee,
        extra_delivery_fee: extra,
      },
    });
  } catch (error) {
    next(error);
  }
}
