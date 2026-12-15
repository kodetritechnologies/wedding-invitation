import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

// GET /api/templates/[slug]
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const template = await getOrSetCache(
      CACHE_KEYS.templateDetail(slug),
      300,
      async () => {
        await dbConnect();

        const doc = await InvitationTemplate.findOne({
          slug,
          status: { $in: ["published", "unpublished"] }, // Allow existing weddings to access manifest even if unpublished
        })
          .select("name slug description thumbnail manifest designSettings price format category likesCount isDefault packagePath")
          .lean<Record<string, any> | null>();

        if (!doc) return null;

        // Prefer fresh manifest.json on disk when available so manifest edits reflect immediately
        const pkgPath = doc.packagePath
          ? path.join(process.cwd(), "public", String(doc.packagePath), "manifest.json")
          : path.join(process.cwd(), "public", "templates", slug, "manifest.json");
        if (fs.existsSync(pkgPath)) {
          try {
            const diskManifest = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
            if (diskManifest && typeof diskManifest === "object") {
              doc.manifest = {
                ...(doc.manifest || {}),
                ...diskManifest,
              };
            }
          } catch {
            // ignore malformed disk manifest and keep DB manifest
          }
        }

        return doc;
      }
    );

    if (!template) {
      return NextResponse.json(
        { success: false, error: "Template not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        template,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || "Failed to load template" },
      { status: 500 }
    );
  }
}
