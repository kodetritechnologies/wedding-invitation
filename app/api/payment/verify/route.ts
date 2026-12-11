import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import Payment from "@/models/Payment";
import { resolvePaymentMode } from "@/lib/payment-mode";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import { getAuthAdmin, signToken } from "@/lib/auth";
import { linkOrCreateCustomerAccount } from "@/lib/order-account";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      dbOrderId,
      isDemo,
    } = body;

    if (!isDemo && (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature)) {
      return NextResponse.json(
        { success: false, error: "Missing required Razorpay verification parameters" },
        { status: 400 }
      );
    }

    await dbConnect();
    const settings = await Payment.findOne().lean();

    if (isDemo) {
      if (resolvePaymentMode(settings?.mode) === "live") {
        return NextResponse.json(
          { success: false, error: "Demo payment is disabled in LIVE mode." },
          { status: 403 }
        );
      }

      const demoOrder = dbOrderId
        ? await Order.findById(dbOrderId)
        : await Order.findOne({ "payment.razorpayOrderId": razorpay_order_id });

      if (!demoOrder || !demoOrder.notes?.isDemo) {
        return NextResponse.json(
          { success: false, error: "Demo order not found" },
          { status: 404 }
        );
      }

      demoOrder.status = "paid";
      demoOrder.payment = {
        ...(demoOrder.payment || {}),
        razorpayPaymentId: razorpay_payment_id || `demo_pay_${Date.now()}`,
        razorpaySignature: "demo_verified",
      };
      await demoOrder.save();

      let issuedToken: string | null = null;
      let linkedUser: { id: string; name: string; email: string } | null = null;
      const auth = getAuthAdmin(req);
      const validCustomer = auth?.userId ? await Customer.exists({ _id: auth.userId }) : null;

      if (auth?.userId && validCustomer) {
        if (!demoOrder.customerId) {
          demoOrder.customerId = auth.userId as any;
          await demoOrder.save();
        }
      } else {
        const account = await linkOrCreateCustomerAccount(demoOrder);
        issuedToken = signToken({
          userId: account._id.toString(),
          email: account.email,
          role: "admin",
          name: account.name,
        });
        linkedUser = {
          id: account._id.toString(),
          name: account.name,
          email: account.email,
        };
      }

      const response = NextResponse.json({
        success: true,
        message: "Demo payment verified and completed!",
        order: demoOrder,
        ...(issuedToken ? { token: issuedToken, user: linkedUser } : {}),
      });

      if (issuedToken) {
        const isHttps = req.nextUrl.protocol === "https:";
        const cookieOpts = {
          httpOnly: true,
          secure: isHttps,
          sameSite: "lax" as const,
          maxAge: 7 * 24 * 60 * 60,
          path: "/",
        };
        response.cookies.set("admin_token", issuedToken, cookieOpts);
        response.cookies.set("auth_token", issuedToken, cookieOpts);
      }

      return response;
    }

    if (!settings) {
      return NextResponse.json(
        { success: false, error: "Payment gateway configuration not found" },
        { status: 500 }
      );
    }

    const isLive = resolvePaymentMode(settings.mode) === "live";
    const keySecret = isLive ? settings.liveKeySecret : settings.testKeySecret;

    if (!keySecret) {
      return NextResponse.json(
        { success: false, error: "Secret key not configured for signature verification" },
        { status: 500 }
      );
    }

    // Verify HMAC-SHA256 signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret.trim())
      .update(text)
      .digest("hex");

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      // Mark as failed if order is found
      if (dbOrderId) {
        await Order.findByIdAndUpdate(dbOrderId, {
          $set: {
            status: "failed",
            "payment.razorpayPaymentId": razorpay_payment_id,
            "payment.razorpaySignature": razorpay_signature,
          },
        });
      }

      return NextResponse.json(
        { success: false, error: "Payment verification failed: Invalid digital signature." },
        { status: 400 }
      );
    }

    // Update order status to paid
    const updatedOrder = await Order.findOneAndUpdate(
      {
        $or: [
          { "payment.razorpayOrderId": razorpay_order_id },
          ...(dbOrderId ? [{ _id: dbOrderId }] : []),
        ],
      },
      {
        $set: {
          status: "paid",
          "payment.razorpayPaymentId": razorpay_payment_id,
          "payment.razorpaySignature": razorpay_signature,
        },
      },
      { new: true }
    );

    let issuedToken: string | null = null;
    let linkedUser: { id: string; name: string; email: string } | null = null;

    if (updatedOrder) {
      const auth = getAuthAdmin(req);
      const validCustomer = auth?.userId ? await Customer.exists({ _id: auth.userId }) : null;

      if (auth?.userId && validCustomer) {
        if (!updatedOrder.customerId) {
          updatedOrder.customerId = auth.userId as any;
          await updatedOrder.save();
        }
      } else {
        const account = await linkOrCreateCustomerAccount(updatedOrder);

        issuedToken = signToken({
          userId: account._id.toString(),
          email: account.email,
          role: "admin",
          name: account.name,
        });

        linkedUser = {
          id: account._id.toString(),
          name: account.name,
          email: account.email,
        };
      }
    }

    const response = NextResponse.json({
      success: true,
      message: "Payment successfully verified and completed!",
      order: updatedOrder,
      ...(issuedToken ? { token: issuedToken, user: linkedUser } : {}),
    });

    if (issuedToken) {
      const isHttps = req.nextUrl.protocol === "https:";
      const cookieOpts = {
        httpOnly: true,
        secure: isHttps,
        sameSite: "lax" as const,
        maxAge: 7 * 24 * 60 * 60,
        path: "/",
      };
      response.cookies.set("admin_token", issuedToken, cookieOpts);
      response.cookies.set("auth_token", issuedToken, cookieOpts);
    }

    return response;
  } catch (error: any) {
    console.error("Razorpay Verify Error:", error);
    const message = error?.message || "Failed to verify Razorpay payment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
