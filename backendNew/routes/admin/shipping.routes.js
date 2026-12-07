import express from "express";
import { authenticateUser } from "../../middlewares/auth.middleware.js";
import { checkAdminRole } from "../../middlewares/admin.middleware.js";
import {
  getShippingSettingsController,
  updateShippingSettingsController,
} from "../../controllers/admin/shipping.controller.js";

const router = express.Router();

router.use(authenticateUser);
router.use(checkAdminRole);

router.get("/settings", getShippingSettingsController);
router.put("/settings", updateShippingSettingsController);

export default router;
