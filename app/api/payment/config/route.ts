import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Payment from "@/models/Payment";
import { resolvePaymentMode } from "@/lib/payment-mode";

export async function GET() {
  try {
    await dbConnect();
    const settings = await Payment.findOne().lean();
    const effectiveMode = resolvePaymentMode(settings?.mode);
    const isLive = effectiveMode === "live";

    if (!settings || !settings.isActive) {
      return NextResponse.json({
        success: true,
        isActive: false,
        mode: effectiveMode,
        keyId: "",
        currency: "INR",
        demoAvailable: !isLive,
      });
    }

    const keyId = isLive ? settings.liveKeyId : settings.testKeyId;

    return NextResponse.json({
      success: true,
      isActive: settings.isActive && Boolean(keyId),
      mode: effectiveMode,
      keyId: keyId || "",
      currency: settings.currency || "INR",
      demoAvailable: !isLive && !keyId,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load payment config";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
