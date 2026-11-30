import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbConnect } from "@/lib/dbConnect";
import Admin from "@/models/Admin";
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
    const admin = await Admin.findById(auth.userId).select("-password").lean<any>();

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
        phone: admin.phone,
        avatar: admin.avatar || "",
        role: "admin",
        businessName: admin.businessName,
        businessTypes: admin.businessTypes,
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
    const { name, phone, businessName, avatar, currentPassword, newPassword } = body;

    await dbConnect();
    const admin = await Admin.findById(auth.userId);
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
    if (typeof phone === "string") {
      updateFields.phone = phone.trim();
    }
    if (typeof businessName === "string") {
      updateFields.businessName = businessName.trim();
    }
    if (typeof avatar === "string") {
      updateFields.avatar = avatar.trim();
    }

    // Password change if requested
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          { success: false, error: "Please enter your current password" },
          { status: 400 }
        );
      }
      if (String(newPassword).length < 6) {
        return NextResponse.json(
          { success: false, error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }
      const isMatch = await bcrypt.compare(String(currentPassword), admin.password);
      if (!isMatch) {
        return NextResponse.json(
          { success: false, error: "Current password is incorrect" },
          { status: 400 }
        );
      }
      updateFields.password = await bcrypt.hash(String(newPassword), 10);
    }

    if (Object.keys(updateFields).length > 0) {
      await Admin.collection.updateOne(
        { _id: admin._id },
        { $set: { ...updateFields, updatedAt: new Date() } }
      );
    }

    const updated = await Admin.findById(admin._id).select("-password").lean<any>();

    return NextResponse.json({
      success: true,
      message: newPassword ? "Password & profile updated" : "Profile updated successfully",
      user: {
        id: admin._id.toString(),
        name: updated?.name || admin.name,
        email: updated?.email || admin.email,
        phone: updated?.phone || "",
        avatar: updated?.avatar || "",
        role: "admin",
        businessName: updated?.businessName || "",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update profile";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
