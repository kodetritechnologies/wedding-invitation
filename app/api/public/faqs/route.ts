import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Faq from "@/models/Faq";

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim().toLowerCase();

    if (slug) {
      const group = await Faq.findOne({ slug }).lean();
      return NextResponse.json(
        {
          success: true,
          faq: group || null,
          faqs: group?.items || [],
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          },
        }
      );
    }

    const groups = await Faq.find().sort({ createdAt: 1 }).lean();
    const faqs = groups.flatMap((g) => g.items || []);

    return NextResponse.json(
      {
        success: true,
        groups,
        faqs,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load FAQs";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
