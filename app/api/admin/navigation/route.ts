import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Navigation from "@/models/Navigation";
import { requireAdmin } from "@/lib/api-guard";

function normalizeSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
}

// GET all navigation items with pagination & search for Super Admin
export async function GET(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();

      const { searchParams } = new URL(req.url);
      const search = searchParams.get("search")?.trim() || "";
      const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
      const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "10", 10) || 10));

      const query: Record<string, unknown> = {};
      if (search) {
        query.$or = [
          { name: { $regex: search, $options: "i" } },
          { slug: { $regex: search, $options: "i" } },
        ];
      }

      const total = await Navigation.countDocuments(query);
      const skip = (page - 1) * limit;

      const navItems = await Navigation.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return NextResponse.json({
        success: true,
        navItems,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load navigation items";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// POST create new navigation item
export async function POST(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();
      const { name, slug } = body;

      if (!name || !String(name).trim()) {
        return NextResponse.json(
          { success: false, error: "Navigation name is required" },
          { status: 400 }
        );
      }

      const finalSlug =
        slug && String(slug).trim() ? normalizeSlug(String(slug)) : normalizeSlug(String(name));

      if (!finalSlug) {
        return NextResponse.json(
          { success: false, error: "Navigation slug is required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const existing = await Navigation.findOne({ slug: finalSlug });
      if (existing) {
        return NextResponse.json(
          { success: false, error: `Navigation with slug '${finalSlug}' already exists` },
          { status: 400 }
        );
      }

      const navItem = await Navigation.create({
        name: String(name).trim(),
        slug: finalSlug,
      });

      return NextResponse.json({
        success: true,
        message: "Navigation item created successfully",
        navItem,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create navigation item";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
