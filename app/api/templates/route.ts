import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

// GET /api/templates - Get all published templates (optional ?category=wedding filter)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "all").toLowerCase().trim();
    const format = (searchParams.get("format") || "all").toLowerCase().trim();

    const payload = await getOrSetCache(
      CACHE_KEYS.templatesList(category, format),
      300,
      async () => {
        await dbConnect();

        const query: Record<string, any> = { status: "published" };
        if (category && category !== "all") {
          if (category === "wedding") {
            query.$or = [
              { category: "wedding" },
              { category: { $exists: false } },
              { category: "" },
            ];
          } else {
            query.category = category;
          }
        }

        if (format && format !== "all") {
          if (format === "website") {
            const websiteCond = {
              $or: [
                { format: "website" },
                { format: { $exists: false } },
                { format: "" },
                { format: null },
              ],
            };
            if (query.$or) {
              query.$and = [{ $or: query.$or }, websiteCond];
              delete query.$or;
            } else {
              query.$or = websiteCond.$or;
            }
          } else {
            query.format = format;
          }
        }

        const templates = await InvitationTemplate.find(query)
          .select("name slug description thumbnail screens category format price likesCount isDefault createdAt")
          .sort({ createdAt: -1 })
          .lean();

        // Find the current default template for live demo showcase
        const defaultTemplate =
          templates.find((t: any) => t.isDefault) ||
          (await InvitationTemplate.findOne({ isDefault: true })
            .select("name slug description thumbnail category format price isDefault")
            .lean()) ||
          templates[0] ||
          null;

        return {
          success: true,
          templates,
          defaultTemplate,
        };
      }
    );

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch templates" },
      { status: 500 }
    );
  }
}
