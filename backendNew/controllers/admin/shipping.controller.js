import {
  getShippingSettingsService,
  updateShippingSettingsService,
} from "../../services/admin/shipping.service.js";

export async function getShippingSettingsController(req, res, next) {
  try {
    const settings = await getShippingSettingsService();
    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}

export async function updateShippingSettingsController(req, res, next) {
  try {
    const settings = await updateShippingSettingsService(req.body);
    return res.status(200).json({
      success: true,
      message: "Shipping settings updated",
      data: settings,
    });
  } catch (error) {
    next(error);
  }
}
