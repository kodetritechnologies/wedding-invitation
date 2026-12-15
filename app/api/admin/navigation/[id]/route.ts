import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Navigation from "@/models/Navigation";
import { CACHE_KEYS, redisDel } from "@/lib/redis";
import { requireAdmin } from "@/lib/api-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function normalizeSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
}

// GET single navigation item
export async function GET(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      await dbConnect();

      const navItem = await Navigation.findById(id).lean();
      if (!navItem) {
        return NextResponse.json(
          { success: false, error: "Navigation item not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        navItem,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to fetch navigation item";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// PUT update navigation item
export async function PUT(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      const body = await req.json();

      if (!body.name || !String(body.name).trim()) {
        return NextResponse.json(
          { success: false, error: "Navigation name cannot be empty" },
          { status: 400 }
        );
      }

      const finalSlug =
        body.slug && String(body.slug).trim()
          ? normalizeSlug(String(body.slug))
          : normalizeSlug(String(body.name));

      if (!finalSlug) {
        return NextResponse.json(
          { success: false, error: "Navigation slug is required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const duplicate = await Navigation.findOne({ slug: finalSlug, _id: { $ne: id } });
      if (duplicate) {
        return NextResponse.json(
          { success: false, error: `Slug '${finalSlug}' is already used by another navigation item` },
          { status: 400 }
        );
      }

      const updated = await Navigation.findByIdAndUpdate(
        id,
        {
          $set: {
            name: String(body.name).trim(),
            slug: finalSlug,
          },
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Navigation item not found" },
          { status: 404 }
        );
      }

      await redisDel(CACHE_KEYS.publicNavigation);

      return NextResponse.json({
        success: true,
        message: "Navigation item updated successfully",
        navItem: updated,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update navigation item";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// DELETE navigation item
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      await dbConnect();

      const deleted = await Navigation.findByIdAndDelete(id);

      if (!deleted) {
        return NextResponse.json(
          { success: false, error: "Navigation item not found" },
          { status: 404 }
        );
      }

      await redisDel(CACHE_KEYS.publicNavigation);

      return NextResponse.json({
        success: true,
        message: "Navigation item deleted successfully",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to delete navigation item";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
