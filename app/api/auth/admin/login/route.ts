import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import Admin from "@/models/Admin";
import Order from "@/models/Order";
import { hashPassword, isOtpTestMode, signToken, TEST_OTP, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawIdentifier = String(body.identifier || body.email || "").trim();
    const otp = body.otp ? String(body.otp).trim() : "";
    const password = body.password ? String(body.password) : "";

    if (!rawIdentifier) {
      return NextResponse.json(
        { success: false, error: "Email ya mobile number enter karein." },
        { status: 400 }
      );
    }

    if (!otp && !password) {
      return NextResponse.json(
        { success: false, error: "OTP enter karein." },
        { status: 400 }
      );
    }

    await dbConnect();

    const normalized = rawIdentifier.toLowerCase();
    const isEmail = normalized.includes("@");
    const digits = rawIdentifier.replace(/[^0-9]/g, "");

    const lookupOr: Record<string, unknown>[] = [];
    if (isEmail) {
      lookupOr.push({ email: normalized });
    } else {
      lookupOr.push({ phone: rawIdentifier });
      if (digits && digits !== rawIdentifier) {
        lookupOr.push({ phone: digits });
      }
      if (digits) {
        lookupOr.push({ email: `guest_${digits}@guest.Mangal Patrika.in` });
      }
    }

    let admin = await Admin.findOne({ $or: lookupOr });

    if (otp) {
      if (!isOtpTestMode() || otp !== TEST_OTP) {
        return NextResponse.json(
          { success: false, error: "Galat OTP! Test mode me 1234 enter karein." },
          { status: 401 }
        );
      }

      if (!admin) {
        // Auto-create client account on first OTP login
        const accountEmail = isEmail
          ? normalized
          : `guest_${digits || Date.now()}@guest.Mangal Patrika.in`;
        const randomPwd = crypto.randomBytes(16).toString("hex");
        const hashedPassword = await hashPassword(randomPwd);

        admin = await Admin.create({
          name: isEmail ? normalized.split("@")[0] : `Guest ${digits.slice(-4)}`,
          email: accountEmail,
          password: hashedPassword,
          phone: !isEmail ? rawIdentifier : undefined,
          role: "admin",
          status: "active",
          isAutoCreated: false,
        });
      }
    } else {
      if (!admin) {
        return NextResponse.json(
          { success: false, error: "Account nahi mila. OTP se login karein." },
          { status: 401 }
        );
      }
      const isMatch = await verifyPassword(password, admin.password);
      if (!isMatch) {
        return NextResponse.json(
          { success: false, error: "Invalid email or password" },
          { status: 401 }
        );
      }
    }

    if (admin.status !== "active") {
      return NextResponse.json(
        {
          success: false,
          error: "Your account is inactive or suspended.",
        },
        { status: 403 }
      );
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    // Link any unlinked paid orders matching email or phone
    const orderMatch: Record<string, unknown>[] = [];
    if (admin.email && !admin.email.endsWith("@guest.Mangal Patrika.in")) {
      orderMatch.push({ customerEmail: admin.email });
    }
    if (admin.phone) {
      orderMatch.push({ customerPhone: admin.phone });
    }
    if (!isEmail && digits) {
      orderMatch.push({ customerPhone: digits });
    }

    if (orderMatch.length > 0) {
      await Order.updateMany(
        {
          status: "paid",
          $or: [{ userId: { $exists: false } }, { userId: null }],
          $and: [{ $or: orderMatch }],
        },
        { $set: { userId: admin._id } }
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
        businessName: admin.businessName,
        businessTypes: admin.businessTypes,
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
