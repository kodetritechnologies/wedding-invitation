import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Customer from "@/models/Customer";
import { getAuthAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthAdmin(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin session required" },
        { status: 401 }
      );
    }

    await dbConnect();
    const admin = await Customer.findById(auth.userId).lean<any>();

    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Admin account not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        avatar: admin.avatar || "",
        role: "admin",
        createdAt: admin.createdAt,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch admin profile";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = getAuthAdmin(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Session required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { name, avatar } = body;

    await dbConnect();
    const admin = await Customer.findById(auth.userId);
    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Account not found" },
        { status: 404 }
      );
    }

    const updateFields: Record<string, any> = {};

    if (typeof name === "string" && name.trim()) {
      updateFields.name = name.trim();
    }
    if (typeof avatar === "string") {
      updateFields.avatar = avatar.trim();
    }

    if (Object.keys(updateFields).length > 0) {
      await Customer.collection.updateOne(
        { _id: admin._id },
        { $set: { ...updateFields, updatedAt: new Date() } }
      );
    }

    const updated = await Customer.findById(admin._id).lean<any>();

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: admin._id.toString(),
        name: updated?.name || admin.name,
        email: updated?.email || admin.email,
        avatar: updated?.avatar || "",
        role: "admin",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update profile";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
