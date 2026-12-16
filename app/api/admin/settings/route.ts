import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import SiteSettings from "@/models/SiteSettings";
import { CACHE_KEYS, redisDel } from "@/lib/redis";
import { requireAdmin } from "@/lib/api-guard";

// GET Super Admin Site Settings
export async function GET(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();
      let settings = await SiteSettings.findOne().lean();

      if (!settings) {
        settings = await SiteSettings.create({});
      }

      return NextResponse.json({
        success: true,
        settings,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load settings";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// PUT / UPDATE Super Admin Site Settings
export async function PUT(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();

      await dbConnect();

      // Build partial $set so Website Settings and SMTP Settings can be saved independently
      const setPayload: Record<string, unknown> = {};

      if (body.siteName !== undefined) setPayload.siteName = body.siteName;
      if (body.siteTagline !== undefined) setPayload.siteTagline = body.siteTagline;
      if (body.logoUrl !== undefined) setPayload.logoUrl = body.logoUrl;
      if (body.logoText !== undefined) setPayload.logoText = body.logoText;
      if (body.faviconUrl !== undefined) setPayload.faviconUrl = body.faviconUrl;
      if (body.address !== undefined) {
        setPayload.address = {
          formattedAddress: body.address?.formattedAddress,
          city: body.address?.city,
          state: body.address?.state,
          pincode: body.address?.pincode,
          country: body.address?.country,
        };
      }
      if (body.contact !== undefined) {
        setPayload.contact = {
          email: body.contact?.email,
          phone: body.contact?.phone,
          whatsapp: body.contact?.whatsapp,
          workingHours: body.contact?.workingHours,
        };
      }
      if (body.socialLinks !== undefined) {
        setPayload.socialLinks = {
          instagram: body.socialLinks?.instagram,
          facebook: body.socialLinks?.facebook,
          youtube: body.socialLinks?.youtube,
          twitter: body.socialLinks?.twitter,
        };
      }
      if (body.footer !== undefined) {
        setPayload.footer = {
          copyrightText: body.footer?.copyrightText,
          tagline: body.footer?.tagline,
        };
      }
      if (body.announcementBar !== undefined) {
        setPayload.announcementBar = {
          enabled: body.announcementBar?.enabled ?? true,
          text: body.announcementBar?.text,
        };
      }
      if (body.popupBanner !== undefined) {
        setPayload.popupBanner = {
          enabled: Boolean(body.popupBanner?.enabled),
          imageUrl: String(body.popupBanner?.imageUrl ?? "").trim(),
          linkUrl: String(body.popupBanner?.linkUrl ?? "").trim(),
        };
      }
      if (body.defaultMusic !== undefined) {
        setPayload.defaultMusic = {
          fileName: body.defaultMusic?.fileName ?? "",
          fileUrl: body.defaultMusic?.fileUrl ?? "",
        };
      }
      if (body.defaultShagun !== undefined) {
        setPayload.defaultShagun = {
          qrUrl: String(body.defaultShagun?.qrUrl ?? "").trim(),
          upiId: String(body.defaultShagun?.upiId ?? "").trim(),
          label: String(body.defaultShagun?.label ?? "").trim() || "Shagun & Blessings",
        };
      }
      if (body.smtp !== undefined) {
        const existing = await SiteSettings.findOne().select("smtp").lean();
        const incomingPass =
          typeof body.smtp?.pass === "string" && body.smtp.pass.trim() !== ""
            ? body.smtp.pass
            : existing?.smtp?.pass || "";
        setPayload.smtp = {
          host: String(body.smtp?.host ?? "").trim(),
          port: Number(body.smtp?.port) || 587,
          secure: Boolean(body.smtp?.secure),
          user: String(body.smtp?.user ?? "").trim(),
          pass: incomingPass,
          fromEmail: String(body.smtp?.fromEmail ?? "").trim(),
          fromName: String(body.smtp?.fromName ?? "").trim(),
        };
      }

      // Upsert the single settings document
      const updatedSettings = await SiteSettings.findOneAndUpdate(
        {},
        { $set: setPayload },
        { new: true, upsert: true, runValidators: true, strict: false }
      );

      await redisDel(CACHE_KEYS.publicSettings);

      return NextResponse.json({
        success: true,
        message: "Website settings updated successfully",
        settings: updatedSettings,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update settings";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
