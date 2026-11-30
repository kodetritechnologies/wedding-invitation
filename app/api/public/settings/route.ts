import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import SiteSettings from "@/models/SiteSettings";

export async function GET() {
  try {
    await dbConnect();

    let settings = await SiteSettings.findOne().lean();

    if (!settings) {
      // Seed default settings on initial call
      settings = await SiteSettings.create({
        siteName: "Mangal Patrika",
        siteTagline: "Royal Digital Wedding Patrika & Multi-Client SaaS",
        logoUrl: "",
        logoText: "Mangal Patrika",
        faviconUrl: "/favicon.ico",
        address: {
          formattedAddress: "Vijay Nagar, Indore, Madhya Pradesh â€¢ 452010",
          city: "Indore",
          state: "Madhya Pradesh",
          pincode: "452010",
          country: "India",
        },
        contact: {
          email: "namaste@Mangal Patrika.kodetri.com",
          phone: "+91 98260 12345",
          whatsapp: "919826012345",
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
            "Â© 2026 Mangal Patrika. Partner by Kodetri Technologies.",
          tagline:
            "â€œKalyanam, Mangalyam, Shubham.â€ Reimagining Indian wedding invitations into timeless, interactive digital patrika experiences.",
        },
        announcementBar: {
          enabled: true,
          text: "âœ¦ à¤¶à¥à¤­ à¤µà¤¿à¤µà¤¾à¤¹ â€¢ Royal Digital Wedding Patrika & Guest Management âœ¦",
        },
      });
    }

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load site settings";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
