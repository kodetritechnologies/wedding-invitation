import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payment from "@/models/Payment";
import { requireAdmin } from "@/lib/api-guard";
import { isProductionEnvironment, resolvePaymentMode } from "@/lib/payment-mode";

// GET Super Admin Payment Gateway Settings
export async function GET(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();
      let settings = await Payment.findOne().lean();

      if (!settings) {
        settings = await Payment.create({
          isActive: true,
          mode: isProductionEnvironment() ? "live" : "test",
          testKeyId: "",
          testKeySecret: "",
          liveKeyId: "",
          liveKeySecret: "",
          currency: "INR",
        });
      }

      return NextResponse.json({
        success: true,
        isProduction: isProductionEnvironment(),
        effectiveMode: resolvePaymentMode(settings.mode),
        settings,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to load payment settings";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// PUT / UPDATE Super Admin Payment Gateway Settings
export async function PUT(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();
      await dbConnect();

      const {
        isActive,
        mode,
        testKeyId,
        testKeySecret,
        liveKeyId,
        liveKeySecret,
        currency,
      } = body;

      const effectiveMode = isProductionEnvironment()
        ? "live"
        : mode === "live"
          ? "live"
          : "test";

      const updated = await Payment.findOneAndUpdate(
        {},
        {
          $set: {
            isActive: typeof isActive === "boolean" ? isActive : true,
            mode: effectiveMode,
            testKeyId: (testKeyId || "").trim(),
            testKeySecret: (testKeySecret || "").trim(),
            liveKeyId: (liveKeyId || "").trim(),
            liveKeySecret: (liveKeySecret || "").trim(),
            currency: (currency || "INR").trim().toUpperCase(),
          },
        },
        { new: true, upsert: true, runValidators: true }
      );

      return NextResponse.json({
        success: true,
        message: "Razorpay payment settings updated successfully",
        isProduction: isProductionEnvironment(),
        effectiveMode,
        settings: updated,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update payment settings";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
