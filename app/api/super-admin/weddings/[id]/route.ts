import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import WeddingEvent from "@/models/WeddingEvent";
import Guest from "@/models/Guest";
import { requireSuperAdmin } from "@/lib/api-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// DELETE /api/super-admin/weddings/[id] - Permanently delete a wedding and its events/guests
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  return requireSuperAdmin(req, async () => {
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
