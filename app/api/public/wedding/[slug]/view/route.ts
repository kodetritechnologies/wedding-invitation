import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import Guest from "@/models/Guest";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await req.json().catch(() => ({}));
    const guestCode = String(body?.guestCode || "").trim();

    if (!guestCode) {
      return NextResponse.json({ success: false, message: "Missing guestCode" }, { status: 400 });
    }

    await dbConnect();
    const wedding = await Wedding.findOne({ slug }).select("_id").lean();
    if (!wedding) {
      return NextResponse.json({ success: false, message: "Wedding not found" }, { status: 404 });
    }

    const guest = await Guest.findOne({
      weddingId: wedding._id,
      inviteCode: guestCode,
    });

    if (!guest) {
      return NextResponse.json({ success: false, message: "Guest not found" }, { status: 404 });
    }

    guest.viewCount = (guest.viewCount || 0) + 1;
    if (!guest.viewedAt) {
      guest.viewedAt = new Date();
    }
    if (guest.distributionStatus !== "rsvp_received") {
      guest.distributionStatus = "viewed";
    }
    await guest.save();

    return NextResponse.json({
      success: true,
      viewCount: guest.viewCount,
      viewedAt: guest.viewedAt,
      distributionStatus: guest.distributionStatus,
    });
  } catch (err) {
    console.error("Track view error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}

