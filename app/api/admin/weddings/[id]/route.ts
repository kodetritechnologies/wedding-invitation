import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import WeddingEvent from "@/models/WeddingEvent";
import Guest from "@/models/Guest";
import { requireAdmin } from "@/lib/api-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// PATCH /api/admin/weddings/[id] - Update wedding settings (e.g. Shagun on/off, QR, UPI)
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      const body = await req.json().catch(() => ({}));
      await dbConnect();

      const updateFields: Record<string, unknown> = {};
      if (typeof body.shagunEnabled === "boolean") {
        updateFields["settings.shagunEnabled"] = body.shagunEnabled;
      }
      if (typeof body.shagunQrUrl === "string") {
        updateFields["settings.shagunQrUrl"] = body.shagunQrUrl.trim();
      }
      if (typeof body.shagunUpiId === "string") {
        updateFields["settings.shagunUpiId"] = body.shagunUpiId.trim();
      }
      if (typeof body.shagunLabel === "string") {
        updateFields["settings.shagunLabel"] = body.shagunLabel.trim() || "Shagun & Blessings";
      }

      if (Object.keys(updateFields).length === 0) {
        return NextResponse.json(
          { success: false, error: "No valid fields to update" },
          { status: 400 }
        );
      }

      const updated = await Wedding.findByIdAndUpdate(
        id,
        { $set: updateFields },
        { new: true, strict: false }
      ).lean();

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Wedding not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, wedding: updated });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to update wedding";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// DELETE /api/super-admin/weddings/[id] - Permanently delete a wedding and its events/guests
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      await dbConnect();

      const deleted = await Wedding.findByIdAndDelete(id);

      if (!deleted) {
        return NextResponse.json(
          { success: false, error: "Wedding not found" },
          { status: 404 }
        );
      }

      await Promise.all([
        WeddingEvent.deleteMany({ weddingId: id }),
        Guest.deleteMany({ weddingId: id }),
      ]);

      return NextResponse.json({
        success: true,
        message: "Wedding deleted successfully",
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to delete wedding";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
