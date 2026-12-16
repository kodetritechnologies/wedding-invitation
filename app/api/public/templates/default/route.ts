import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { getOrSetCache, getPublicCacheHeaders } from "@/lib/redis";

export async function GET() {
  try {
    const template = await getOrSetCache("templates:default", 300, async () => {
      await dbConnect();

      // 1. Look for explicitly marked default template
      let doc = await InvitationTemplate.findOne({ isDefault: true })
        .select("name slug description thumbnail category format price isDefault")
        .lean();

      // 2. If none marked, fallback to latest published template
      if (!doc) {
        doc = await InvitationTemplate.findOne({ status: "published" })
          .sort({ createdAt: -1 })
          .select("name slug description thumbnail category format price isDefault")
          .lean();
      }

      return doc || null;
    });

    if (!template) {
      return NextResponse.json(
        {
          success: true,
          defaultTemplate: null,
          previewUrl: "/templates",
        },
        { headers: getPublicCacheHeaders(300, 3600, 60) }
      );
    }

    return NextResponse.json(
      {
        success: true,
        defaultTemplate: template,
        previewUrl: `/preview/${encodeURIComponent(template.slug)}`,
      },
      { headers: getPublicCacheHeaders(300, 3600, 60) }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to fetch default template" },
      { status: 500 }
    );
  }
}
