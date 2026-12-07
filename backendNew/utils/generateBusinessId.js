import { customAlphabet } from "nanoid";

const orderSuffix = customAlphabet("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 9);
const referralSuffix = customAlphabet("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", 6);

export function generateReferralId() {
    return `USR${referralSuffix()}`;
}

export function generateOrderNumber() {
    return `ORD-${orderSuffix()}`;
}

export async function uniqueReferralId(prisma, maxAttempts = 8) {
    for (let i = 0; i < maxAttempts; i++) {
        const referral_id = generateReferralId();
        const exists = await prisma.user.findUnique({ where: { referral_id } });
        if (!exists) return referral_id;
    }
    throw new Error("Could not generate unique referral_id");
}

export async function uniqueOrderNumber(client, maxAttempts = 8) {
    for (let i = 0; i < maxAttempts; i++) {
        const order_number = generateOrderNumber();
        const exists = await client.order.findUnique({ where: { order_number } });
        if (!exists) return order_number;
    }
    throw new Error("Could not generate unique order_number");
}