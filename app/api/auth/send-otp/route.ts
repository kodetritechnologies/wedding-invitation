import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Otp from "@/models/Otp";
import { ALLOWED_ADMIN_EMAIL, isOtpTestMode, normalizeOtpKey } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim();
    const role = body.role === "admin" ? "admin" : "client";

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: "Please enter your email address." },
        { status: 400 }
      );
    }

    const normalized = identifier.toLowerCase();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);

    if (!isEmail) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    if (role === "admin" && normalized !== ALLOWED_ADMIN_EMAIL) {
      return NextResponse.json(
        {
          success: false,
          error: `Only authorized admin (${ALLOWED_ADMIN_EMAIL}) can log in.`,
        },
        { status: 403 }
      );
    }

    const testMode = isOtpTestMode();

    if (!testMode) {
      await dbConnect();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
      const targetEmail = isEmail ? normalized : "";

      if (!targetEmail) {
        return NextResponse.json(
          {
            success: false,
            error: "OTP ke liye kripya apna valid Email address enter karein.",
          },
          { status: 400 }
        );
      }

      const randomOtp = crypto.randomInt(1000, 10000).toString();
      const key = normalizeOtpKey(identifier);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await Otp.findOneAndUpdate(
        { key, role },
        { otp: randomOtp, expiresAt },
        { upsert: true, new: true }
      );

      await sendOtpEmail(targetEmail, randomOtp);
    }

    return NextResponse.json({
      success: true,
      message: "OTP has been sent to your email.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to send OTP";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
