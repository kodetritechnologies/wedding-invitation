import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Client from "@/models/Client";
import { getAuthUser } from "@/lib/auth";

// GET /api/admin/clients - List clients belonging to logged-in Admin
export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search");
    const status = searchParams.get("status") || "active";
    const shagunFilter = searchParams.get("shagunFilter") || "all";
    const inviteFilter = searchParams.get("inviteFilter") || "all";
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    // Strict tenant isolation: query MUST include customerId
    const query: Record<string, unknown> = {
      customerId: auth.userId,
    };

    if (status !== "all") {
      query.status = status;
    }

    const andConditions: Record<string, unknown>[] = [];

    if (shagunFilter === "received") {
      andConditions.push({
        $or: [
          { shagunAmount: { $gt: 0 } },
          { shagunNote: { $exists: true, $ne: "" } },
        ],
      });
    } else if (shagunFilter === "pending") {
      andConditions.push(
        { $or: [{ shagunAmount: { $exists: false } }, { shagunAmount: { $lte: 0 } }] },
        { $or: [{ shagunNote: { $exists: false } }, { shagunNote: "" }] }
      );
    }

    if (inviteFilter === "sent") {
      andConditions.push({ invitationSent: true });
    } else if (inviteFilter === "pending") {
      andConditions.push({
        $or: [{ invitationSent: false }, { invitationSent: { $exists: false } }],
      });
    }

    if (search) {
      andConditions.push({
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
          { phone: { $regex: search, $options: "i" } },
          { shagunNote: { $regex: search, $options: "i" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    // Aggregate Shagun summary across all active families for this user
    const customerObjectId = mongoose.Types.ObjectId.isValid(auth.userId)
      ? new mongoose.Types.ObjectId(auth.userId)
      : auth.userId;

    const [summaryAgg] = await Client.aggregate([
      { $match: { customerId: customerObjectId, status: "active" } },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: { $ifNull: ["$shagunAmount", 0] } },
          totalFamilies: { $sum: 1 },
          contributorsCount: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $gt: [{ $ifNull: ["$shagunAmount", 0] }, 0] },
                    {
                      $and: [
                        { $ne: [{ $ifNull: ["$shagunNote", ""] }, ""] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
          invitedCount: {
            $sum: {
              $cond: [{ $eq: ["$invitationSent", true] }, 1, 0],
            },
          },
        },
      },
    ]);

    const shagunSummary = {
      totalAmount: summaryAgg?.totalAmount || 0,
      totalFamilies: summaryAgg?.totalFamilies || 0,
      contributorsCount: summaryAgg?.contributorsCount || 0,
      invitedCount: summaryAgg?.invitedCount || 0,
    };

    const total = await Client.countDocuments(query);
    let clientQuery = Client.find(query).sort({ createdAt: -1 });

    if (pageParam || limitParam) {
      const page = Math.max(1, parseInt(pageParam || "1", 10));
      const limit = Math.max(1, Math.min(100, parseInt(limitParam || "10", 10)));
      const skip = (page - 1) * limit;
      clientQuery = clientQuery.skip(skip).limit(limit);

      const clients = await clientQuery;
      return NextResponse.json({
        success: true,
        count: clients.length,
        clients,
        shagunSummary,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    }

    const clients = await clientQuery;

    return NextResponse.json({
      success: true,
      count: clients.length,
      clients,
      shagunSummary,
      pagination: {
        total,
        page: 1,
        limit: clients.length,
        totalPages: 1,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch clients";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST /api/admin/clients - Create a new client
export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      email,
      phone,
      address,
      notes,
      shagunAmount,
      shagunType,
      shagunNote,
      shagunReceivedAt,
      invitationSent,
    } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Client name is required" },
        { status: 400 }
      );
    }

    const parsedShagunAmount =
      shagunAmount !== undefined && shagunAmount !== "" && shagunAmount !== null
        ? Math.max(0, Number(shagunAmount) || 0)
        : 0;
    const validShagunType = ["cash", "upi", "gift", "both"].includes(shagunType)
      ? shagunType
      : "cash";

    await dbConnect();

    // Create client linked explicitly to auth.userId
    const newClient = await Client.create({
      customerId: auth.userId,
      name: name.trim(),
      email: email?.trim().toLowerCase() || undefined,
      phone: phone?.trim() || undefined,
      address: address?.trim() || undefined,
      notes: notes?.trim() || undefined,
      shagunAmount: parsedShagunAmount,
      shagunType: validShagunType,
      shagunNote: shagunNote?.trim() || undefined,
      shagunReceivedAt: shagunReceivedAt
        ? new Date(shagunReceivedAt)
        : parsedShagunAmount > 0 || shagunNote?.trim()
          ? new Date()
          : undefined,
      invitationSent: Boolean(invitationSent),
      invitationSentAt: invitationSent ? new Date() : undefined,
      status: "active",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Client created successfully",
        client: newClient,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create client";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
