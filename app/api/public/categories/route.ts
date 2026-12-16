import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Category from "@/models/Category";
import { CACHE_KEYS, getOrSetCache, getPublicCacheHeaders } from "@/lib/redis";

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
        headers: getPublicCacheHeaders(300, 3600, 60),
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load categories";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
