import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Category from "@/models/Category";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export async function GET() {
  try {
    const categories = await getOrSetCache(
      CACHE_KEYS.publicCategories,
      300,
      async () => {
        await dbConnect();
        return Category.find().sort({ order: 1, createdAt: 1 }).lean();
      }
    );

    return NextResponse.json(
      {
        success: true,
        categories,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load categories";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
