import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Order from "@/models/Order";

// POST /api/payment/fail - Marks a pending order as failed when Razorpay checkout reports failure
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dbOrderId, razorpayOrderId, razorpayPaymentId, reason } = body;

    if (!dbOrderId && !razorpayOrderId) {
      return NextResponse.json(
        { success: false, error: "Order identifier is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    const query = dbOrderId
      ? { _id: dbOrderId, status: { $ne: "paid" as const } }
      : { "payment.razorpayOrderId": razorpayOrderId, status: { $ne: "paid" as const } };

    await Order.findOneAndUpdate(query, {
      $set: {
        status: "failed",
        ...(razorpayPaymentId ? { "payment.razorpayPaymentId": razorpayPaymentId } : {}),
        "notes.failureReason": reason || "Payment failed or declined",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to record payment failure";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
