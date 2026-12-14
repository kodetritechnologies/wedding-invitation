import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Faq from "@/models/Faq";
import { requireAdmin } from "@/lib/api-guard";

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeItems(rawItems: unknown) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .map((item) => ({
      question: String((item as { question?: unknown })?.question || "").trim(),
      answer: String((item as { answer?: unknown })?.answer || "").trim(),
    }))
    .filter((item) => item.question && item.answer);
}

// GET all FAQ groups with pagination & search for Super Admin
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

      const total = await Faq.countDocuments(query);
      const skip = (page - 1) * limit;

      const faqs = await Faq.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      return NextResponse.json({
        success: true,
        faqs,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load FAQs";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// POST create new FAQ group
export async function POST(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();
      const { name, slug, items } = body;

      if (!name || !String(name).trim()) {
        return NextResponse.json(
          { success: false, error: "FAQ group name is required" },
          { status: 400 }
        );
      }

      const finalSlug =
        slug && String(slug).trim() ? generateSlug(String(slug)) : generateSlug(String(name));

      if (!finalSlug) {
        return NextResponse.json(
          { success: false, error: "A valid slug is required" },
          { status: 400 }
        );
      }

      const cleanItems = sanitizeItems(items);
      if (cleanItems.length === 0) {
        return NextResponse.json(
          { success: false, error: "At least one question and answer is required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const existing = await Faq.findOne({ slug: finalSlug });
      if (existing) {
        return NextResponse.json(
          { success: false, error: `FAQ group with slug '${finalSlug}' already exists` },
          { status: 400 }
        );
      }

      const faq = await Faq.create({
        name: String(name).trim(),
        slug: finalSlug,
        items: cleanItems,
      });

      return NextResponse.json({
        success: true,
        message: "FAQ group created successfully",
        faq,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create FAQ";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
