import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Admin from "@/models/Admin";
import {
  ALLOWED_ADMIN_EMAIL,
  signToken,
  verifyLoginOtp,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").toLowerCase().trim();
    const otp = body.otp ? String(body.otp).trim() : "";

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Admin email is required" },
        { status: 400 }
      );
    }

    if (email !== ALLOWED_ADMIN_EMAIL) {
      return NextResponse.json(
        {
          success: false,
          error: `Unauthorized: Sirf ${ALLOWED_ADMIN_EMAIL} hi Admin login kar sakte hain.`,
        },
        { status: 403 }
      );
    }

    if (!otp) {
      return NextResponse.json(
        { success: false, error: "OTP is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    const otpCheck = await verifyLoginOtp(ALLOWED_ADMIN_EMAIL, "admin", otp);
    if (!otpCheck.valid) {
      return NextResponse.json(
        { success: false, error: otpCheck.error || "Invalid OTP" },
        { status: 401 }
      );
    }

    let admin = await Admin.findOne({ email: ALLOWED_ADMIN_EMAIL });
    if (!admin) {
      admin = await Admin.create({
        name: "Mangal Patrika Admin",
        email: ALLOWED_ADMIN_EMAIL,
      });
    }

    const token = signToken({
      userId: admin._id.toString(),
      email: admin.email,
      role: "super_admin",
      name: admin.name,
    });

    const response = NextResponse.json({
      success: true,
      message: "Admin authenticated successfully",
      superAdmin: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        role: "super_admin",
      },
      token,
    });

    const isHttps = req.nextUrl.protocol === "https:";

    response.cookies.set("super_admin_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: unknown) {
    console.error("Admin Login Error:", error);
    const message = error instanceof Error ? error.message : "Authentication failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
