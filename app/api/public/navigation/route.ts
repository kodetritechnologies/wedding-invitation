import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Navigation from "@/models/Navigation";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export async function GET() {
  try {
    const navItems = await getOrSetCache(
      CACHE_KEYS.publicNavigation,
      300,
      async () => {
        await dbConnect();

        const rawNavItems = await Navigation.find().sort({ createdAt: 1 }).lean();

        return rawNavItems
          .filter((item) => {
            const slug = String(item.slug || "").trim();
            return slug !== "/pricing" && slug !== "/pricing/" && slug !== "pricing";
          })
          .map((item) => {
            const rawSlug = String(item.slug || "").trim();
            const href = rawSlug.startsWith("/") ? rawSlug : `/${rawSlug}`;
            return {
              _id: item._id,
              name: item.name,
              slug: item.slug,
              label: item.name,
              href,
              type: "link" as const,
            };
          });
      }
    );

    return NextResponse.json(
      {
        success: true,
        navItems,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load navigation items";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
