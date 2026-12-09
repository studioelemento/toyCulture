import { validateWebhookSignature } from 'razorpay/dist/utils/razorpay-utils.js';
import { prisma } from '../../config/prisma.js';
import {
  getRazorpay,
  getRazorpayPublicKeyId,
  razorpay,
  razorpayReceiptId,
} from '../../config/razorpay.js';
import ErrorWithStatus from '../../config/ErrorWithStatus.js';
import { HTTP_RES } from '../../utils/CONSTANTS.js';
import { scheduleOrderConfirmationEmail } from '../../utils/orderEmail.js';

function checkoutPrefill(user) {
  return {
    name: [user.first_name, user.last_name].filter(Boolean).join(' '),
    email: user.email,
    contact: user.phone || '',
  };
}

function buildCheckoutPayload(order, user, razorpayOrder) {
  return {
    razorpay_order_id: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency || 'INR',
    key_id: getRazorpayPublicKeyId(),
    order_id: order.id,
    order_number: order.order_number,
    prefill: checkoutPrefill(user),
  };
}

function mapRazorpayApiError(err) {
  if (err?.statusCode === 401) {
    throw new ErrorWithStatus(
      'Razorpay authentication failed. Check RAZORPAY_KEY_ID and RAZORPAY_SECRET in backend .env.',
      HTTP_RES.INTERNAL_ERROR
    );
  }
  const desc = err?.error?.description || err?.message;
  if (desc) {
    throw new ErrorWithStatus(desc, err?.statusCode || HTTP_RES.BAD_REQUEST);
  }
  throw err;
}

export async function createRazorpayOrderForShopOrder(order, user) {
  const amountPaise = Math.round(Number(order.total_amount) * 100);
  if (amountPaise < 100) {
    throw new ErrorWithStatus('Order amount too low for online payment', HTTP_RES.BAD_REQUEST);
  }

  const receipt = razorpayReceiptId(
    (order.order_number || 'ord').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)
  );

  let razorpayOrder;
  try {
    razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        order_id: order.id,
        user_id: user.id,
      },
    });
  } catch (err) {
    mapRazorpayApiError(err);
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { razorpay_order_id: razorpayOrder.id },
  });

  return buildCheckoutPayload(order, user, razorpayOrder);
}

/** Resume payment for an unpaid RAZORPAY order (checkout abandoned or failed). */
export async function getRazorpayCheckoutForExistingOrder(userEmail, orderId) {
  const user = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!user) throw new ErrorWithStatus('Unauthorized', HTTP_RES.UNAUTHORIZED);

  const order = await prisma.order.findFirst({
    where: { id: orderId, user_id: user.id, deletedAt: null },
  });
  if (!order) throw new ErrorWithStatus('Order not found', HTTP_RES.NOT_FOUND);
  if (order.payment_method !== 'RAZORPAY') {
    throw new ErrorWithStatus('This order does not use online payment', HTTP_RES.BAD_REQUEST);
  }
  if (order.payment_status === 'PAID') {
    throw new ErrorWithStatus('This order is already paid', HTTP_RES.BAD_REQUEST);
  }
  if (!getRazorpay()) {
    throw new ErrorWithStatus(
      'Online payment is not configured. Try again later or contact support.',
      HTTP_RES.INTERNAL_ERROR
    );
  }

  const amountPaise = Math.round(Number(order.total_amount) * 100);
  if (amountPaise < 100) {
    throw new ErrorWithStatus('Order amount too low for online payment', HTTP_RES.BAD_REQUEST);
  }

  if (order.razorpay_order_id) {
    return {
      razorpay_order_id: order.razorpay_order_id,
      amount: amountPaise,
      currency: 'INR',
      key_id: getRazorpayPublicKeyId(),
      order_id: order.id,
      order_number: order.order_number,
      prefill: checkoutPrefill(user),
    };
  }

  return createRazorpayOrderForShopOrder(order, user);
}

export async function verifyShopOrderPayment(userEmail, {
  order_id,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  if (!order_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ErrorWithStatus('Incomplete payment verification payload', HTTP_RES.BAD_REQUEST);
  }

  const user = await prisma.user.findUnique({ where: { email: userEmail } });
  if (!user) throw new ErrorWithStatus('Unauthorized', HTTP_RES.UNAUTHORIZED);

  const order = await prisma.order.findFirst({
    where: { id: order_id, user_id: user.id, deletedAt: null },
    include: { items: true, shipping_address: true },
  });

  if (!order) throw new ErrorWithStatus('Order not found', HTTP_RES.NOT_FOUND);
  if (order.razorpay_order_id !== razorpay_order_id) {
    throw new ErrorWithStatus('Payment does not match this order', HTTP_RES.BAD_REQUEST);
  }
  if (order.payment_status === 'PAID') {
    return order;
  }

  const secret = process.env.RAZORPAY_SECRET;
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const valid = validateWebhookSignature(body, razorpay_signature, secret);
  if (!valid) {
    throw new ErrorWithStatus('Invalid payment signature', HTTP_RES.BAD_REQUEST);
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      payment_status: 'PAID',
      razorpay_payment_id,
      status: order.status === 'PLACED' ? 'CONFIRMED' : order.status,
      status_history: [
        ...(Array.isArray(order.status_history) ? order.status_history : []),
        {
          status: 'CONFIRMED',
          timestamp: new Date().toISOString(),
          note: 'Online payment received',
        },
      ],
    },
    include: { items: true, shipping_address: true },
  });

  scheduleOrderConfirmationEmail(updated, user);
  return updated;
}