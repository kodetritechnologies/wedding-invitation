import fs from "fs";
import path from "path";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import Category from "@/models/Category";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export interface PublicTemplateDTO {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail?: string;
  screens?: string[];
  category?: string;
  format?: "website" | "video" | "pdf";
  price?: number;
  likesCount?: number;
  isDefault?: boolean;
  createdAt?: string;
}

export interface PublicCategoryDTO {
  _id?: string;
  name: string;
  slug: string;
  subtitle?: string;
  line?: string;
  href?: string;
  icon?: string;
  imageUrl?: string;
}

export async function getPublishedTemplatesServer(
  category = "all",
  format = "all"
): Promise<{
  templates: PublicTemplateDTO[];
  defaultTemplate: PublicTemplateDTO | null;
}> {
  const normCategory = category.toLowerCase().trim() || "all";
  const normFormat = format.toLowerCase().trim() || "all";

  return getOrSetCache(
    CACHE_KEYS.templatesList(normCategory, normFormat),
    300,
    async () => {
      await dbConnect();

      const query: Record<string, any> = { status: "published" };
      if (normCategory !== "all") {
        if (normCategory === "wedding") {
          query.$or = [
            { category: "wedding" },
            { category: { $exists: false } },
            { category: "" },
          ];
        } else {
          query.category = normCategory;
        }
      }

      if (normFormat !== "all") {
        if (normFormat === "website") {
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
          query.format = normFormat;
        }
      }

      const templates = await InvitationTemplate.find(query)
        .select(
          "name slug description thumbnail screens category format price likesCount isDefault createdAt"
        )
        .sort({ createdAt: -1 })
        .lean();

      const defaultTemplate =
        templates.find((t: any) => t.isDefault) ||
        (await InvitationTemplate.findOne({ isDefault: true })
          .select("name slug description thumbnail category format price isDefault")
          .lean()) ||
        templates[0] ||
        null;

      return JSON.parse(
        JSON.stringify({
          templates,
          defaultTemplate,
        })
      );
    }
  );
}

export async function getPublicCategoriesServer(): Promise<PublicCategoryDTO[]> {
  return getOrSetCache(CACHE_KEYS.publicCategories, 300, async () => {
    await dbConnect();
    const categories = await Category.find().sort({ order: 1, createdAt: 1 }).lean();
    return JSON.parse(JSON.stringify(categories));
  });
}

export async function getTemplateDetailServer(
  slug: string
): Promise<Record<string, any> | null> {
  return getOrSetCache(CACHE_KEYS.templateDetail(slug), 300, async () => {
    await dbConnect();

    const doc = await InvitationTemplate.findOne({
      slug,
      status: { $in: ["published", "unpublished"] },
    })
      .select(
        "name slug description thumbnail manifest designSettings price format category likesCount isDefault packagePath"
      )
      .lean<Record<string, any> | null>();

    if (!doc) return null;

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

    return JSON.parse(JSON.stringify(doc));
  });
}
