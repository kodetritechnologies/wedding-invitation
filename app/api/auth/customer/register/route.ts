import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Customer from "@/models/Customer";
import Order from "@/models/Order";
import { signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone } = body;

    if (!name || typeof name !== "string" || name.trim().length < 3) {
      return NextResponse.json(
        { success: false, error: "Full name must be at least 3 characters" },
        { status: 400 }
      );
    }

    if (
      !email ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return NextResponse.json(
        { success: false, error: "A valid email address is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await Customer.findOne({ email: normalizedEmail });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const newAdmin = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
    });

    // Link any unlinked paid orders matching email or phone
    const orderMatch: Record<string, unknown>[] = [{ "customer.email": normalizedEmail }];
    if (phone?.trim()) {
      orderMatch.push({ "customer.phone": phone.trim() });
    }
    await Order.updateMany(
      {
        status: "paid",
        $or: [{ customerId: { $exists: false } }, { customerId: null }],
        $and: [{ $or: orderMatch }],
      },
      { $set: { customerId: newAdmin._id } }
    );

    const token = signToken({
      userId: newAdmin._id.toString(),
      email: newAdmin.email,
      role: "admin",
      name: newAdmin.name,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Admin account registered successfully",
        admin: {
          id: newAdmin._id.toString(),
          name: newAdmin.name,
          email: newAdmin.email,
          role: "admin",
        },
        token,
      },
      { status: 201 }
    );

    response.cookies.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    // Also set auth_token for legacy compatibility
    response.cookies.set("auth_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error: unknown) {
    console.error("Admin Register Error:", error);
    const message = error instanceof Error ? error.message : "Registration failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
