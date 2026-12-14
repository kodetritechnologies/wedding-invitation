import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Faq from "@/models/Faq";
import { requireAdmin } from "@/lib/api-guard";

interface RouteParams {
  params: Promise<{ id: string }>;
}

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

// GET single FAQ group
export async function GET(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      await dbConnect();

      const faq = await Faq.findById(id).lean();
      if (!faq) {
        return NextResponse.json(
          { success: false, error: "FAQ group not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        faq,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to fetch FAQ";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// PUT update FAQ group
export async function PUT(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      const body = await req.json();

      if (!body.name || !String(body.name).trim()) {
        return NextResponse.json(
          { success: false, error: "FAQ group name cannot be empty" },
          { status: 400 }
        );
      }

      const finalSlug =
        body.slug && String(body.slug).trim()
          ? generateSlug(String(body.slug))
          : generateSlug(String(body.name));

      if (!finalSlug) {
        return NextResponse.json(
          { success: false, error: "A valid slug is required" },
          { status: 400 }
        );
      }

      const cleanItems = sanitizeItems(body.items);
      if (cleanItems.length === 0) {
        return NextResponse.json(
          { success: false, error: "At least one question and answer is required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const duplicate = await Faq.findOne({ slug: finalSlug, _id: { $ne: id } });
      if (duplicate) {
        return NextResponse.json(
          { success: false, error: `Slug '${finalSlug}' is already used by another FAQ group` },
          { status: 400 }
        );
      }

      const updated = await Faq.findByIdAndUpdate(
        id,
        {
          $set: {
            name: String(body.name).trim(),
            slug: finalSlug,
            items: cleanItems,
          },
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "FAQ group not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "FAQ group updated successfully",
        faq: updated,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update FAQ";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// DELETE FAQ group
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  return requireAdmin(req, async () => {
    try {
      const { id } = await params;
      await dbConnect();

      const deleted = await Faq.findByIdAndDelete(id);

      if (!deleted) {
        return NextResponse.json(
          { success: false, error: "FAQ group not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "FAQ group deleted successfully",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to delete FAQ";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
