import express from "express";
import {
  checkPincodeController,
  quoteShippingController,
} from "../controllers/shipping.controller.js";

const router = express.Router();

router.get("/pincode/:pincode", checkPincodeController);
router.get("/check", checkPincodeController);
router.get("/quote", quoteShippingController);
router.post("/quote", quoteShippingController);

export default router;
