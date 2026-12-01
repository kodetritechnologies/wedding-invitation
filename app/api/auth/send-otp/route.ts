import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Admin from "@/models/Admin";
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

    if (!testMode) {
      await dbConnect();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
      let targetEmail = isEmail ? normalized : "";

      if (!targetEmail && role === "client") {
        const digits = identifier.replace(/[^0-9]/g, "");
        const existing = await Admin.findOne({
          $or: [{ phone: identifier }, ...(digits ? [{ phone: digits }] : [])],
        })
          .select("email")
          .lean<{ email?: string } | null>();

        if (existing?.email && !existing.email.startsWith("guest_")) {
          targetEmail = existing.email;
        }
      }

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
      message: "OTP aapke email par bhej diya gaya hai.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to send OTP";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
