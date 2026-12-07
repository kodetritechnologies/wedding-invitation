import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import { getAuthUser } from "@/lib/auth";
import Wedding from "@/models/Wedding";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    await dbConnect();

    const wedding = await Wedding.findOne({
      _id: id,
      customerId: auth.userId,
    })
      .select("vendorContacts")
      .lean();

    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      contacts: wedding.vendorContacts || [],
    });
  } catch (err) {
    console.error("Get contacts error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name || "").trim();
    const phone = String(body?.phone || "").trim();

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: "Name and phone are required" },
        { status: 400 }
      );
    }

    await dbConnect();
    const wedding = await Wedding.findOne({
      _id: id,
      customerId: auth.userId,
    });

    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found" },
        { status: 404 }
      );
    }

    if (!wedding.vendorContacts) wedding.vendorContacts = [];
    wedding.vendorContacts.push({
      name,
      phone,
      category: body?.category || "caterer",
      notes: body?.notes ? String(body.notes).trim() : "",
    });
    await wedding.save();

    return NextResponse.json({
      success: true,
      contacts: wedding.vendorContacts,
    });
  } catch (err) {
    console.error("Add contact error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const contactId = req.nextUrl.searchParams.get("contactId") || "";

    await dbConnect();
    const wedding = await Wedding.findOne({
      _id: id,
      customerId: auth.userId,
    });

    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found" },
        { status: 404 }
      );
    }

    wedding.vendorContacts = (wedding.vendorContacts || []).filter(
      (c) => String(c._id) !== contactId
    );
    await wedding.save();

    return NextResponse.json({
      success: true,
      contacts: wedding.vendorContacts,
    });
  } catch (err) {
    console.error("Delete contact error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

