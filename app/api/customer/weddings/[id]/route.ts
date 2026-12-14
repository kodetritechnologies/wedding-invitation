import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import WeddingEvent from "@/models/WeddingEvent";
import Guest from "@/models/Guest";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import InvitationTemplate from "@/models/InvitationTemplate";
import { getAuthUser } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function computeRsvpStats(
  guests: Array<{ rsvpStatus?: string; attendeeCount?: number }>
) {
  let attending = 0;
  let declined = 0;
  let pending = 0;
  let totalExpectedAttendees = 0;

  for (const g of guests) {
    if (g.rsvpStatus === "attending") {
      attending++;
      totalExpectedAttendees += g.attendeeCount || 1;
    } else if (g.rsvpStatus === "declined") {
      declined++;
    } else {
      pending++;
    }
  }

  return {
    totalGuests: guests.length,
    attending,
    declined,
    pending,
    totalExpectedAttendees,
  };
}

// GET /api/customer/weddings/[id] - Get single wedding with analytics/RSVP breakdown
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid wedding ID" },
        { status: 400 }
      );
    }

    const includeGuests = new URL(req.url).searchParams.get("includeGuests") === "1";

    await dbConnect();

    if (includeGuests) {
      // Single-roundtrip fast path for /dashboard/weddings/[id]
      const [wedding, guests] = await Promise.all([
        Wedding.findOne({ _id: id, customerId: auth.userId })
          .select("title brideName groomName weddingDate venue city slug status templateId")
          .populate("templateId", "name slug format")
          .lean(),
        Guest.find({ weddingId: id, customerId: auth.userId })
          .select("name phone email inviteCode rsvpStatus attendeeCount guestMessage createdAt")
          .sort({ createdAt: -1 })
          .lean(),
      ]);

      if (!wedding) {
        return NextResponse.json(
          { success: false, error: "Wedding not found or unauthorized" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        wedding,
        guests,
        rsvpStats: computeRsvpStats(guests),
      });
    }

    const wedding = await Wedding.findOne({ _id: id, customerId: auth.userId })
      .select("-templateContent -gallery -vendorContacts")
      .populate("templateId", "name slug format")
      .lean();

    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found or unauthorized" },
        { status: 404 }
      );
    }

    const [events, statsAgg] = await Promise.all([
      WeddingEvent.find({ weddingId: id, customerId: auth.userId })
        .sort({ order: 1, date: 1 })
        .lean(),
      Guest.aggregate([
        {
          $match: {
            weddingId: new mongoose.Types.ObjectId(id),
            customerId: new mongoose.Types.ObjectId(auth.userId),
          },
        },
        {
          $group: {
            _id: "$rsvpStatus",
            count: { $sum: 1 },
            attendees: { $sum: { $ifNull: ["$attendeeCount", 1] } },
          },
        },
      ]),
    ]);

    const rsvpStats = {
      totalGuests: 0,
      attending: 0,
      declined: 0,
      pending: 0,
      totalExpectedAttendees: 0,
    };
    for (const row of statsAgg) {
      rsvpStats.totalGuests += row.count;
      if (row._id === "attending") {
        rsvpStats.attending = row.count;
        rsvpStats.totalExpectedAttendees = row.attendees;
      } else if (row._id === "declined") {
        rsvpStats.declined = row.count;
      } else if (row._id === "pending") {
        rsvpStats.pending = row.count;
      }
    }

    return NextResponse.json({
      success: true,
      wedding,
      events,
      rsvpStats,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch wedding";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT /api/admin/weddings/[id] - Update wedding
export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();

    await dbConnect();

    const wedding = await Wedding.findOne({ _id: id, customerId: auth.userId });
    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found or unauthorized" },
        { status: 404 }
      );
    }

    if (
      body.templateId &&
      String(body.templateId) !== String(wedding.templateId || "") &&
      auth.role !== "super_admin"
    ) {
      const targetTemplate = await InvitationTemplate.findById(body.templateId)
        .select("_id slug")
        .lean();

      if (!targetTemplate) {
        return NextResponse.json(
          { success: false, error: "Selected template not found" },
          { status: 404 }
        );
      }

      const account = await Customer.findById(auth.userId).select("email").lean();
      const userMatch: Record<string, unknown>[] = [{ customerId: auth.userId }];
      if (
        account?.email &&
        !account.email.endsWith("@guest.mangalpatrika.in") &&
        !account.email.endsWith("@guest.Mangal Patrika.in")
      ) {
        userMatch.push({ "customer.email": account.email.toLowerCase().trim() });
      }

      const paidOrder = await Order.findOne({
        status: "paid",
        $and: [
          { $or: userMatch },
          {
            $or: [
              { templateId: targetTemplate._id },
              { templateSlug: targetTemplate.slug },
            ],
          },
        ],
      })
        .select("_id")
        .lean();

      if (!paidOrder) {
        return NextResponse.json(
          {
            success: false,
            error: "Please purchase this template before selecting it.",
          },
          { status: 403 }
        );
      }
    }

    const allowedFields = [
      "clientId",
      "title",
      "brideName",
      "groomName",
      "weddingDate",
      "venue",
      "city",
      "status",
      "story",
      "familyMessage",
      "contactPersons",
      "settings",
      "templateId",
      "templateContent",
    ];

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        // @ts-expect-error dynamic assign
        wedding[field] = body[field];
      }
    });

    await wedding.save();

    if (body.settings && typeof body.settings === "object") {
      await Wedding.collection.updateOne(
        { _id: wedding._id },
        { $set: { settings: body.settings } }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Wedding updated successfully",
      wedding,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update wedding";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE /api/admin/weddings/[id] - Archive wedding
export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await dbConnect();

    const wedding = await Wedding.findOne({ _id: id, customerId: auth.userId });
    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found or unauthorized" },
        { status: 404 }
      );
    }

    wedding.status = "archived";
    await wedding.save();

    return NextResponse.json({
      success: true,
      message: "Wedding archived successfully",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to archive wedding";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
