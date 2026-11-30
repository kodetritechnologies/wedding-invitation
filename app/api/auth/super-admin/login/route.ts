import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import SuperAdmin from "@/models/SuperAdmin";
import {
  ALLOWED_ADMIN_EMAIL,
  hashPassword,
  isOtpTestMode,
  signToken,
  TEST_OTP,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").toLowerCase().trim();
    const otp = body.otp ? String(body.otp).trim() : "";
    const password = body.password ? String(body.password) : "";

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

    if (!otp && !password) {
      return NextResponse.json(
        { success: false, error: "OTP is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Strictly queried against the dedicated `superadmins` collection for the single allowed admin
    let superAdmin = await SuperAdmin.findOne({ email: ALLOWED_ADMIN_EMAIL });

    if (otp) {
      if (!isOtpTestMode() || otp !== TEST_OTP) {
        return NextResponse.json(
          { success: false, error: "Galat OTP! Test mode me 1234 enter karein." },
          { status: 401 }
        );
      }

      if (!superAdmin) {
        const randomPwd = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await hashPassword(randomPwd);
        superAdmin = await SuperAdmin.create({
          name: "Mangal Patrika Admin",
          email: ALLOWED_ADMIN_EMAIL,
          password: hashedPassword,
          role: "super_admin",
          status: "active",
        });
      }
    } else {
      if (!superAdmin) {
        return NextResponse.json(
          { success: false, error: "Invalid Super Admin credentials" },
          { status: 401 }
        );
      }

      const isMatch = await verifyPassword(password, superAdmin.password);
      if (!isMatch) {
        return NextResponse.json(
          { success: false, error: "Invalid Super Admin credentials" },
          { status: 401 }
        );
      }
    }

    if (superAdmin.status !== "active") {
      return NextResponse.json(
        { success: false, error: "Super Admin account is deactivated" },
        { status: 403 }
      );
    }

    // Update last login
    superAdmin.lastLogin = new Date();
    await superAdmin.save();

    const token = signToken({
      userId: superAdmin._id.toString(),
      email: superAdmin.email,
      role: "super_admin",
      name: superAdmin.name,
    });

    const response = NextResponse.json({
      success: true,
      message: "Super Admin authenticated successfully",
      superAdmin: {
        id: superAdmin._id.toString(),
        name: superAdmin.name,
        email: superAdmin.email,
        role: "super_admin",
      },
      token,
    });

    const isHttps = req.nextUrl.protocol === "https:";

    // Dedicated Super Admin Cookie
    response.cookies.set("super_admin_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: unknown) {
    console.error("Super Admin Login Error:", error);
    const message = error instanceof Error ? error.message : "Authentication failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
