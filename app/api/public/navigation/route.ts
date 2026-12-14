import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Navigation from "@/models/Navigation";

export async function GET() {
  try {
    await dbConnect();

    const rawNavItems = await Navigation.find().sort({ createdAt: 1 }).lean();

    const navItems = rawNavItems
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

    return NextResponse.json(
      {
        success: true,
        navItems,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load navigation items";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
