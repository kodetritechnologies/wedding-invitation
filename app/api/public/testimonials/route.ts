import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Testimonial from "@/models/Testimonial";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export async function GET() {
  try {
    const testimonials = await getOrSetCache(
      CACHE_KEYS.publicTestimonials,
      300,
      async () => {
        await dbConnect();
        return Testimonial.find({ status: "active" })
          .sort({ createdAt: -1 })
          .lean();
      }
    );

    return NextResponse.json(
      {
        success: true,
        testimonials,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load testimonials";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
