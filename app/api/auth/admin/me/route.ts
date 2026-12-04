import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Admin from "@/models/Admin";
import { getAuthSuperAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthSuperAdmin(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin access required" },
        { status: 401 }
      );
    }

    await dbConnect();
    const admin = await Admin.findById(auth.userId).lean();

    if (!admin) {
      return NextResponse.json(
        { success: false, error: "Admin record not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      superAdmin: {
        id: admin._id.toString(),
        name: admin.name,
        email: admin.email,
        role: "super_admin",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch Admin profile";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
