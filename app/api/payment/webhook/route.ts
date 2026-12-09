import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import Payment from "@/models/Payment";
import { resolvePaymentMode } from "@/lib/payment-mode";
import Order from "@/models/Order";
import { linkOrCreateCustomerAccount } from "@/lib/order-account";

// POST /api/payment/webhook - Razorpay Webhook handler for payment.captured / order.paid / payment.failed
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json(
        { success: false, error: "Missing Razorpay webhook signature" },
        { status: 400 }
      );
    }

    await dbConnect();
    const settings = await Payment.findOne().lean();
    const isLive = resolvePaymentMode(settings?.mode) === "live";
    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      (isLive ? settings?.liveKeySecret : settings?.testKeySecret);

    if (!webhookSecret) {
      return NextResponse.json(
        { success: false, error: "Webhook secret is not configured" },
        { status: 500 }
      );
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret.trim())
      .update(rawBody)
      .digest("hex");

    if (expectedSignature !== signature) {
      return NextResponse.json(
        { success: false, error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    const event = JSON.parse(rawBody);
    const eventType: string = event?.event || "";
    const paymentEntity = event?.payload?.payment?.entity;
    const orderEntity = event?.payload?.order?.entity;

    const rzpOrderId = paymentEntity?.order_id || orderEntity?.id;
    const rzpPaymentId = paymentEntity?.id;

    if (!rzpOrderId) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const order = await Order.findOne({ "payment.razorpayOrderId": rzpOrderId });
    if (!order) {
      return NextResponse.json({ success: true, notFound: true });
    }

    if (eventType === "payment.captured" || eventType === "order.paid") {
      if (order.status !== "paid") {
        order.status = "paid";
        if (rzpPaymentId) {
          order.payment = { ...(order.payment || {}), razorpayPaymentId: rzpPaymentId };
        }
        await order.save();
      }
      if (!order.customerId) {
        await linkOrCreateCustomerAccount(order);
      }
    } else if (eventType === "payment.failed") {
      if (order.status !== "paid") {
        order.status = "failed";
        if (rzpPaymentId) {
          order.payment = { ...(order.payment || {}), razorpayPaymentId: rzpPaymentId };
        }
        order.notes = {
          ...(order.notes || {}),
          failureReason: paymentEntity?.error_description || "Payment failed via webhook",
        };
        await order.save();
      }
    }

    return NextResponse.json({ success: true, event: eventType });
  } catch (error: unknown) {
    console.error("Razorpay Webhook Error:", error);
    const message = error instanceof Error ? error.message : "Webhook processing failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
