import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import SiteSettings from "@/models/SiteSettings";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

export async function GET() {
  try {
    const safeSettings = await getOrSetCache(
      CACHE_KEYS.publicSettings,
      300,
      async () => {
        await dbConnect();

        let settings = await SiteSettings.findOne().select("-smtp").lean();

        if (!settings) {
          // Seed default settings on initial call
          settings = await SiteSettings.create({
            siteName: "Mangal Patrika",
            siteTagline: "Royal Digital Wedding Patrika & Multi-Client SaaS",
            logoUrl: "",
            logoText: "Mangal Patrika",
            faviconUrl: "/favicon.ico",
            address: {
              formattedAddress: "Vijay Nagar, Indore, Madhya Pradesh • 452010",
              city: "Indore",
              state: "Madhya Pradesh",
              pincode: "452010",
              country: "India",
            },
            contact: {
              email: "namaste@Mangal Patrika.kodetri.com",
              phone: "+91 62660 21949",
              whatsapp: "916266021949",
              workingHours: "Mon - Sun: 10:00 AM - 7:00 PM IST",
            },
            socialLinks: {
              instagram: "",
              facebook: "",
              youtube: "",
              twitter: "",
            },
            footer: {
              copyrightText:
                "© 2026 Mangal Patrika. Partner by Kodetri Technologies.",
              tagline:
                "“Kalyanam, Mangalyam, Shubham.” Reimagining Indian wedding invitations into timeless, interactive digital patrika experiences.",
            },
            announcementBar: {
              enabled: true,
              text: "✦ शुभ विवाह • Royal Digital Wedding Patrika & Guest Management ✦",
            },
            popupBanner: {
              enabled: false,
              imageUrl: "",
              linkUrl: "",
            },
            defaultMusic: {
              fileName: "",
              fileUrl: "",
            },
            defaultShagun: {
              qrUrl: "",
              upiId: "",
              label: "Shagun & Blessings",
            },
          });
        }

        const parsed = JSON.parse(JSON.stringify(settings)) as Record<string, unknown>;
        delete parsed.smtp;
        return parsed;
      }
    );

    return NextResponse.json(
      {
        success: true,
        settings: safeSettings,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load site settings";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
