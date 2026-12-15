import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Faq from "@/models/Faq";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim().toLowerCase();

    if (slug) {
      const data = await getOrSetCache(
        CACHE_KEYS.publicFaqs(slug),
        300,
        async () => {
          await dbConnect();
          const group = await Faq.findOne({ slug }).lean();
          return {
            success: true,
            faq: group || null,
            faqs: group?.items || [],
          };
        }
      );

      return NextResponse.json(data, {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      });
    }

    const data = await getOrSetCache(
      CACHE_KEYS.publicFaqs("all"),
      300,
      async () => {
        await dbConnect();
        const groups = await Faq.find().sort({ createdAt: 1 }).lean();
        const faqs = groups.flatMap((g) => g.items || []);
        return {
          success: true,
          groups,
          faqs,
        };
      }
    );

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load FAQs";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
