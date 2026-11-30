import { NextRequest, NextResponse } from "next/server";
import { ALLOWED_ADMIN_EMAIL, isOtpTestMode, TEST_OTP } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim();
    const role = body.role === "admin" ? "admin" : "client";

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: "Email ya mobile number enter karein." },
        { status: 400 }
      );
    }

    const normalized = identifier.toLowerCase();

    if (role === "admin") {
      if (normalized !== ALLOWED_ADMIN_EMAIL) {
        return NextResponse.json(
          {
            success: false,
            error: `Sirf authorized admin (${ALLOWED_ADMIN_EMAIL}) hi login kar sakte hain.`,
          },
          { status: 403 }
        );
      }
    } else {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
      const digits = identifier.replace(/[^0-9]/g, "");
      if (!isEmail && digits.length < 10) {
        return NextResponse.json(
          {
            success: false,
            error: "Valid email address ya 10-digit mobile number enter karein.",
          },
          { status: 400 }
        );
      }
    }

    const testMode = isOtpTestMode();

    return NextResponse.json({
      success: true,
      testMode,
      message: testMode
        ? `Test Mode active hai — OTP ${TEST_OTP} enter karein.`
        : "OTP bheja gaya hai.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to send OTP";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
