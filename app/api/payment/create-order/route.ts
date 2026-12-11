import { NextRequest, NextResponse } from "next/server";
import Razorpay from "razorpay";
import { dbConnect } from "@/lib/dbConnect";
import Payment from "@/models/Payment";
import { resolvePaymentMode } from "@/lib/payment-mode";
import Order from "@/models/Order";
import InvitationTemplate from "@/models/InvitationTemplate";
import { getAuthAdmin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      templateSlug,
      templateTitle,
      amount,
      customerName,
      customerEmail,
      customerPhone,
      useDemo,
    } = body;

    const normalizedEmail = String(customerEmail || "").toLowerCase().trim();
    if (!templateSlug || !customerName || !normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json(
        { success: false, error: "Template slug, customer name, and a valid email are required" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Verify authoritative price & templateId from DB when available
    const templateDoc = await InvitationTemplate.findOne({
      slug: String(templateSlug).trim(),
    })
      .select("_id name price")
      .lean();

    const authoritativeAmount =
      templateDoc && typeof templateDoc.price === "number" && templateDoc.price > 0
        ? templateDoc.price
        : Number(amount);

    if (isNaN(authoritativeAmount) || authoritativeAmount <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid amount specified" },
        { status: 400 }
      );
    }

    const resolvedTitle = templateDoc?.name || templateTitle || templateSlug;
    const settings = await Payment.findOne().lean();

    const isLive = resolvePaymentMode(settings?.mode) === "live";
    const keyId = isLive ? settings?.liveKeyId : settings?.testKeyId;
    const keySecret = isLive ? settings?.liveKeySecret : settings?.testKeySecret;
    const currency = settings?.currency || "INR";

    const receiptId = `rcpt_${Date.now()}`.slice(0, 40);
    const amountInPaise = Math.round(authoritativeAmount * 100);
    const internalOrderId = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const auth = getAuthAdmin(req);

    // Demo fallback when in test mode (explicitly requested or gateway inactive/unconfigured in non-live mode)
    const shouldUseDemoMode =
      !isLive && (Boolean(useDemo) || !settings || !settings.isActive || !keyId || !keySecret);

    if (shouldUseDemoMode) {
      const demoOrderId = `demo_order_${Date.now()}`;
      const paymentOrder = await Order.create({
        orderId: internalOrderId,
        ...(auth?.userId ? { customerId: auth.userId } : {}),
        ...(templateDoc?._id ? { templateId: templateDoc._id } : {}),
        payment: {
          razorpayOrderId: demoOrderId,
        },
        templateSlug,
        templateTitle: resolvedTitle,
        amount: authoritativeAmount,
        currency,
        status: "created",
        customer: {
          name: customerName,
          email: normalizedEmail,
          phone: customerPhone || "",
        },
        notes: {
          receiptId,
          isDemo: true,
        },
      });

      return NextResponse.json({
        success: true,
        isDemo: true,
        orderId: demoOrderId,
        amount: amountInPaise,
        currency,
        keyId: "demo_test_key",
        dbOrderId: paymentOrder._id,
        internalOrderId,
        mode: "test",
      });
    }

    if (!settings || !settings.isActive || !keyId || !keySecret) {
      return NextResponse.json(
        {
          success: false,
          error: "Razorpay LIVE credentials are not configured or gateway is disabled.",
        },
        { status: 400 }
      );
    }

    // Initialize Razorpay instance with active mode credentials
    const razorpay = new Razorpay({
      key_id: keyId.trim(),
      key_secret: keySecret.trim(),
    });

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency,
      receipt: receiptId,
      notes: {
        templateSlug: String(templateSlug),
        templateTitle: String(resolvedTitle),
        customerName: String(customerName),
        customerPhone: String(customerPhone || ""),
        mode: settings.mode,
      },
    });

    const paymentOrder = await Order.create({
      orderId: internalOrderId,
      ...(auth?.userId ? { customerId: auth.userId } : {}),
      ...(templateDoc?._id ? { templateId: templateDoc._id } : {}),
      payment: {
        razorpayOrderId: rzpOrder.id,
      },
      templateSlug,
      templateTitle: resolvedTitle,
      amount: authoritativeAmount,
      currency,
      status: "created",
      customer: {
        name: customerName,
        email: normalizedEmail,
        phone: customerPhone || "",
      },
      notes: {
        receiptId,
      },
    });

    return NextResponse.json({
      success: true,
      isDemo: false,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId,
      dbOrderId: paymentOrder._id,
      internalOrderId,
      mode: settings.mode,
    });
  } catch (error: any) {
    console.error("Razorpay Create Order Error:", error);
    const errorMsg =
      error?.error?.description ||
      error?.message ||
      "Failed to create Razorpay payment order. Check gateway credentials.";
    return NextResponse.json(
      { success: false, error: errorMsg },
      { status: 500 }
    );
  }
}
