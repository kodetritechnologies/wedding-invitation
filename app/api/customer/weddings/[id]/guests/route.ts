import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import Guest, { GuestCategory } from "@/models/Guest";
import { getAuthUser } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function generateInviteCode(): string {
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

// GET /api/admin/weddings/[id]/guests - List guests with search and RSVP filter
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    await dbConnect();

    // Verify wedding ownership without loading the full Wedding document
    const weddingExists = await Wedding.exists({ _id: id, customerId: auth.userId });
    if (!weddingExists) {
      return NextResponse.json(
        { success: false, error: "Wedding not found or unauthorized" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search");
    const rsvpStatus = searchParams.get("rsvpStatus");
    const includeEvents = searchParams.get("includeEvents") === "1";

    const query: Record<string, unknown> = {
      weddingId: id,
      customerId: auth.userId,
    };

    if (rsvpStatus && rsvpStatus !== "all") {
      query.rsvpStatus = rsvpStatus;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    let guestQuery = Guest.find(query).sort({ createdAt: -1 });
    if (includeEvents) {
      guestQuery = guestQuery
        .populate("invitedEvents", "title eventType date")
        .populate("attendingEvents", "title eventType date");
    }
    const guests = await guestQuery.lean();

    return NextResponse.json({
      success: true,
      count: guests.length,
      guests,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch guests";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST /api/admin/weddings/[id]/guests - Add guest
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const { name, phone, email, invitedEvents, attendeeCount, side, category, address, notes } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Guest name is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    // Verify wedding ownership
    const wedding = await Wedding.findOne({ _id: id, customerId: auth.userId });
    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found or unauthorized" },
        { status: 404 }
      );
    }

    // Generate unique invite code for this wedding
    let inviteCode = generateInviteCode();
    while (await Guest.exists({ weddingId: id, inviteCode })) {
      inviteCode = generateInviteCode();
    }

    const validCategories = new Set<GuestCategory>([
      "family",
      "relative",
      "friend",
      "neighbour",
      "office",
      "business",
      "society",
      "other",
    ]);
    const rawCat =
      typeof category === "string" ? category.trim().toLowerCase() : "";
    const resolvedCategory: GuestCategory = validCategories.has(
      rawCat as GuestCategory
    )
      ? (rawCat as GuestCategory)
      : "relative";

    const newGuest = await Guest.create({
      weddingId: id,
      customerId: auth.userId,
      name: name.trim(),
      phone: phone?.trim() || undefined,
      email: email?.trim().toLowerCase() || undefined,
      side: side === "groom" ? "groom" : "bride",
      category: resolvedCategory,
      address: typeof address === "string" && address.trim() ? address.trim() : undefined,
      notes: typeof notes === "string" && notes.trim() ? notes.trim() : undefined,
      inviteCode,
      invitedEvents: Array.isArray(invitedEvents) ? invitedEvents : [],
      attendeeCount: typeof attendeeCount === "number" && attendeeCount > 0 ? attendeeCount : 1,
      rsvpStatus: "pending",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Guest added successfully",
        guest: newGuest,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to add guest";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
