import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Navigation from "@/models/Navigation";
import Category from "@/models/Category";
import { CACHE_KEYS, redisDel } from "@/lib/redis";
import { requireAdmin } from "@/lib/api-guard";

export async function POST(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();

      const activeCategories = await Category.find()
        .sort({ order: 1 })
        .lean();

      const existingNavItems = await Navigation.find().lean();
      let createdCount = 0;

      for (const cat of activeCategories) {
        const targetSlug = `/templates?category=${cat.slug}`;
        const exists = existingNavItems.some(
          (n) =>
            String(n.slug || "").toLowerCase() === targetSlug.toLowerCase() ||
            String(n.name || "").toLowerCase() === String(cat.name || "").toLowerCase()
        );

        if (!exists) {
          await Navigation.create({
            name: cat.name,
            slug: targetSlug,
          });
          createdCount += 1;
        }
      }

      const allNavItems = await Navigation.find()
        .sort({ createdAt: -1 })
        .lean();

      await redisDel(CACHE_KEYS.publicNavigation);

      return NextResponse.json({
        success: true,
        message:
          createdCount > 0
            ? `Successfully synced ${createdCount} categories to navigation!`
            : "All categories are already present in navigation.",
        createdCount,
        navItems: allNavItems,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to sync categories";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
