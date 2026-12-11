import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import { signToken, verifyLoginOtp } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawIdentifier = String(body.identifier || body.email || "").trim();
    const otp = body.otp ? String(body.otp).trim() : "";

    if (!rawIdentifier) {
      return NextResponse.json(
        { success: false, error: "Please enter your email address." },
        { status: 400 }
      );
    }

    if (!otp) {
      return NextResponse.json(
        { success: false, error: "Please enter the OTP." },
        { status: 400 }
      );
    }

    const normalized = rawIdentifier.toLowerCase();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
    if (!isEmail) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    await dbConnect();

    const otpCheck = await verifyLoginOtp(rawIdentifier, "client", otp);
    if (!otpCheck.valid) {
      return NextResponse.json(
        { success: false, error: otpCheck.error || "Invalid OTP" },
        { status: 401 }
      );
    }

    const accountEmail = normalized;
    let admin = await Customer.findOne({ email: accountEmail });

    if (!admin) {
      // Auto-create client account on first OTP login
      admin = await Customer.create({
        name: normalized.split("@")[0],
        email: accountEmail,
      });
    }

    // Link any unlinked paid orders matching email
    if (admin.email) {
      await Order.updateMany(
        {
          status: "paid",
          $or: [{ customerId: { $exists: false } }, { customerId: null }],
          "customer.email": admin.email,
        },
        { $set: { customerId: admin._id } }
      );
    }

    const token = signToken({
      userId: admin._id.toString(),
      email: admin.email,
      role: "admin",
      name: admin.name,
    });

    const response = NextResponse.json({
      success: true,
      message: "Login successful",
      user: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        role: "admin",
      },
      admin: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        role: "admin",
      },
      token,
    });

    const isHttps = req.nextUrl.protocol === "https:";

    response.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    response.cookies.set("auth_token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: unknown) {
    console.error("Admin Login Error:", error);
    const message = error instanceof Error ? error.message : "Login failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
