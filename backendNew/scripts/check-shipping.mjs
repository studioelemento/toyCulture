import "../utils/env.js";
import { prisma } from "../config/prisma.js";

const settings = await prisma.shippingSettings.findUnique({
  where: { id: "default" },
});
const pinCount = await prisma.serviceablePincode.count({
  where: { is_active: true },
});
const coupon = await prisma.coupon.findUnique({ where: { code: "TOY10" } });

console.log(
  JSON.stringify(
    {
      shippingSettings: settings,
      activeServiceablePincodes: pinCount,
      couponTOY10: coupon
        ? { code: coupon.code, active: coupon.is_active, type: coupon.type, value: coupon.value }
        : null,
    },
    null,
    2
  )
);

await prisma.$disconnect();