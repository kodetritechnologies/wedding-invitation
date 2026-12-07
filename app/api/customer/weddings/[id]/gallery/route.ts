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
      .select("gallery")
      .lean();

    if (!wedding) {
      return NextResponse.json(
        { success: false, error: "Wedding not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      gallery: wedding.gallery || [],
    });
  } catch (err) {
    console.error("Get gallery error:", err);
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
    const url = String(body?.url || "").trim();
    if (!url) {
      return NextResponse.json(
        { success: false, error: "Photo URL is required" },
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

    if (!wedding.gallery) wedding.gallery = [];
    wedding.gallery.push({
      url,
      category: body?.category || "couple",
      caption: body?.caption ? String(body.caption).trim() : "",
      showOnInvite: body?.showOnInvite !== false,
    });
    await wedding.save();

    return NextResponse.json({
      success: true,
      gallery: wedding.gallery,
    });
  } catch (err) {
    console.error("Add gallery photo error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
    const photoId = String(body?.photoId || "").trim();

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

    const item = (wedding.gallery || []).find(
      (g) => String(g._id) === photoId
    );
    if (!item) {
      return NextResponse.json(
        { success: false, error: "Photo not found" },
        { status: 404 }
      );
    }

    if (typeof body.showOnInvite === "boolean") {
      item.showOnInvite = body.showOnInvite;
    }
    if (typeof body.category === "string") {
      item.category = body.category;
    }
    if (typeof body.caption === "string") {
      item.caption = body.caption.trim();
    }

    await wedding.save();

    return NextResponse.json({
      success: true,
      gallery: wedding.gallery,
    });
  } catch (err) {
    console.error("Update gallery photo error:", err);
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
    const photoId = req.nextUrl.searchParams.get("photoId") || "";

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

    wedding.gallery = (wedding.gallery || []).filter(
      (g) => String(g._id) !== photoId
    );
    await wedding.save();

    return NextResponse.json({
      success: true,
      gallery: wedding.gallery,
    });
  } catch (err) {
    console.error("Delete gallery photo error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

