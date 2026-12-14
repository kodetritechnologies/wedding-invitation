import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Category from "@/models/Category";
import { requireAdmin } from "@/lib/api-guard";

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// GET all categories with pagination & optional search for Super Admin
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
          { subtitle: { $regex: search, $options: "i" } },
        ];
      }

      const total = await Category.countDocuments(query);
      const skip = (page - 1) * limit;

      const categories = await Category.find(query)
        .sort({ order: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return NextResponse.json({
        success: true,
        categories,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load categories";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// POST create new category
export async function POST(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();
      const { name, slug, subtitle, icon, imageUrl, order } = body;

      if (!name || !name.trim()) {
        return NextResponse.json(
          { success: false, error: "Category name is required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const finalSlug = (slug && slug.trim()) ? generateSlug(slug) : generateSlug(name);
      if (!finalSlug) {
        return NextResponse.json(
          { success: false, error: "A valid slug is required" },
          { status: 400 }
        );
      }

      // Check for duplicate slug
      const existing = await Category.findOne({ slug: finalSlug });
      if (existing) {
        return NextResponse.json(
          { success: false, error: `A category with slug '${finalSlug}' already exists` },
          { status: 400 }
        );
      }

      const category = await Category.create({
        name: name.trim(),
        slug: finalSlug,
        subtitle: subtitle ? subtitle.trim() : "",
        icon: icon ? icon.trim() : "",
        imageUrl: imageUrl ? imageUrl.trim() : "",
        order: Number(order) || 0,
      });

      return NextResponse.json({
        success: true,
        message: "Category created successfully",
        category,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create category";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
