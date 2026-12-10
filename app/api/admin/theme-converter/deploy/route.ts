import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/api-guard";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { TemplateManager } from "@/lib/template-engine";
import { convertImageBufferToWebp } from "@/lib/imageUpload";

export async function POST(req: NextRequest) {
  return requireAdmin(req, async (_req, ctx) => {
    try {
      await dbConnect();
      const body = await req.json();

      const {
        name,
        slug,
        description,
        category = "wedding",
        zipBase64,
        thumbnailBase64,
        thumbnailMimeType,
      } = body;

      if (!name || !slug || !zipBase64) {
        return NextResponse.json(
          { success: false, error: "name, slug, and zipBase64 are required." },
          { status: 400 }
        );
      }

      const cleanSlug = String(slug)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_-]/g, "-");

      const existing = await InvitationTemplate.findOne({ slug: cleanSlug });
      if (existing) {
        return NextResponse.json(
          {
            success: false,
            error: `A template with slug '${cleanSlug}' already exists. Please use a different slug.`,
          },
          { status: 409 }
        );
      }

      const zipBuffer = Buffer.from(zipBase64, "base64");
      const deployResult = await TemplateManager.extractAndDeployZip(cleanSlug, zipBuffer);

      let thumbnailUrl = "";
      if (thumbnailBase64) {
        const uploadsDir = path.join(process.cwd(), "public", "uploads", "templates");
        await fs.mkdir(uploadsDir, { recursive: true });
        const origExt = thumbnailMimeType?.includes("png") ? ".png" : ".jpg";
        const { buffer: finalBuffer, ext: finalExt } = await convertImageBufferToWebp(
          Buffer.from(thumbnailBase64, "base64"),
          origExt
        );
        const filename = `${cleanSlug}-thumb-${Date.now()}${finalExt}`;
        await fs.writeFile(path.join(uploadsDir, filename), finalBuffer);
        thumbnailUrl = `/uploads/templates/${filename}`;
      }

      const designSettings: Record<string, any> = {};
      for (const setting of deployResult.manifest.designSettings || []) {
        if (setting.default !== undefined) {
          designSettings[setting.key] = setting.default;
        }
      }

      const template = await InvitationTemplate.create({
        name: String(name).trim(),
        slug: cleanSlug,
        description: String(description || deployResult.manifest.description || "").trim(),
        thumbnail: thumbnailUrl,
        packagePath: `templates/${cleanSlug}`,
        zipPath: `templates/${cleanSlug}.zip`,
        manifest: deployResult.manifest,
        designSettings,
        category,
        format: "website",
        status: "draft",
        createdBy: ctx.user.userId,
      });

      return NextResponse.json(
        {
          success: true,
          message: "Template deployed to Templates catalog as draft!",
          template,
        },
        { status: 201 }
      );
    } catch (err: any) {
      console.error("Theme converter deploy error:", err);
      return NextResponse.json(
        { success: false, error: err.message || "Failed to deploy converted template" },
        { status: 500 }
      );
    }
  });
}
