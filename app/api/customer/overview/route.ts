import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { getAuthUser } from "@/lib/auth";
import Wedding from "@/models/Wedding";
import Guest from "@/models/Guest";
import WeddingEvent from "@/models/WeddingEvent";
import Order from "@/models/Order";

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    await dbConnect();

    const [weddings, guests, eventsCount, ordersCount] = await Promise.all([
      Wedding.find({ customerId: auth.userId })
        .select("_id title brideName groomName slug weddingDate venueName")
        .lean(),
      Guest.find({ customerId: auth.userId })
        .select(
          "_id weddingId name phone inviteCode distributionStatus rsvpStatus attendeeCount expectedMembers invitationSent invitationSentAt viewedAt viewCount submittedAt"
        )
        .lean(),
      WeddingEvent.countDocuments({ customerId: auth.userId }),
      Order.countDocuments({ customerId: auth.userId }),
    ]);

    const weddingMap = new Map(
      weddings.map((w) => [String(w._id), w])
    );

    let cardsSent = 0;
    let viewed = 0;
    let rsvpConfirmed = 0;
    let expectedPlates = 0;
    let pendingRemindersCount = 0;

    const activities: Array<{
      id: string;
      type: "viewed" | "rsvp" | "shared";
      guestName: string;
      timestamp: string;
      detail: string;
    }> = [];

    const pendingReminders: Array<{
      _id: string;
      name: string;
      phone?: string;
      inviteCode: string;
      weddingSlug: string;
      coupleNames: string;
      status: string;
    }> = [];

    for (const g of guests) {
      const st =
        g.distributionStatus || (g.invitationSent ? "shared" : "not_sent");

      if (st !== "not_sent") cardsSent++;
      if (st === "viewed" || st === "rsvp_received" || (g.viewCount || 0) > 0) {
        viewed++;
      }
      if (g.rsvpStatus === "attending") {
        rsvpConfirmed++;
        expectedPlates += g.attendeeCount || g.expectedMembers || 1;
      }

      if (st !== "viewed" && st !== "rsvp_received") {
        pendingRemindersCount++;
        if (pendingReminders.length < 6) {
          const w = weddingMap.get(String(g.weddingId));
          const coupleNames =
            w?.brideName && w?.groomName
              ? `${w.brideName} & ${w.groomName}`
              : w?.title || "Wedding";
          pendingReminders.push({
            _id: String(g._id),
            name: g.name,
            phone: g.phone,
            inviteCode: g.inviteCode,
            weddingSlug: w?.slug || "",
            coupleNames,
            status: st,
          });
        }
      }

      if (g.submittedAt) {
        activities.push({
          id: `${g._id}-rsvp`,
          type: "rsvp",
          guestName: g.name,
          timestamp: new Date(g.submittedAt).toISOString(),
          detail:
            g.rsvpStatus === "attending"
              ? `RSVP Confirmed (${g.attendeeCount || 1} members)`
              : "RSVP Declined",
        });
      }
      if (g.viewedAt) {
        activities.push({
          id: `${g._id}-view`,
          type: "viewed",
          guestName: g.name,
          timestamp: new Date(g.viewedAt).toISOString(),
          detail: `Card viewed (${g.viewCount || 1}x)`,
        });
      }
      if (g.invitationSentAt) {
        activities.push({
          id: `${g._id}-sent`,
          type: "shared",
          guestName: g.name,
          timestamp: new Date(g.invitationSentAt).toISOString(),
          detail: "Card shared via WhatsApp",
        });
      }
    }

    activities.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return NextResponse.json({
      success: true,
      stats: {
        totalGuests: guests.length,
        cardsSent,
        viewed,
        rsvpConfirmed,
        expectedPlates,
        pendingReminders: pendingRemindersCount,
        activeFunctions: eventsCount,
        totalOrders: ordersCount,
      },
      recentActivity: activities.slice(0, 8),
      pendingReminders,
    });
  } catch (err) {
    console.error("Customer overview error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

