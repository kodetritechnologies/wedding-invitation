import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Wedding from "@/models/Wedding";
import InvitationTemplate from "@/models/InvitationTemplate";
import Guest from "@/models/Guest";
import { TemplateManager } from "@/lib/template-engine";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

// GET /api/public/wedding/[slug]/render - Return rendered HTML for the dynamic wedding template
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;
    await dbConnect();

    const wedding = await Wedding.findOne({
      slug: slug.toLowerCase(),
      status: { $in: ["published", "draft"] },
    }).lean<Record<string, any> | null>();

    if (!wedding) {
      return new NextResponse("Wedding not found", { status: 404 });
    }

    let template = null;
    if (wedding.templateId) {
      template = await InvitationTemplate.findById(wedding.templateId);
    }

    // If no template assigned, try finding the default royal-wedding template
    if (!template) {
      template = await InvitationTemplate.findOne({
        slug: "royal-wedding",
        status: "published",
      });
    }

    if (!template) {
      return new NextResponse("No template assigned or available", { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const guestCode = searchParams.get("guest")?.trim();
    let guestInfo: {
      name: string;
      phone?: string;
      inviteCode: string;
      rsvpStatus: string;
      attendeeCount: number;
      guestMessage?: string;
    } | null = null;

    if (guestCode) {
      const guestDoc = await Guest.findOne({
        weddingId: wedding._id,
        inviteCode: guestCode.toUpperCase(),
      })
        .select("name phone inviteCode rsvpStatus attendeeCount guestMessage")
        .lean();

      if (guestDoc) {
        guestInfo = {
          name: guestDoc.name,
          phone: guestDoc.phone,
          inviteCode: guestDoc.inviteCode,
          rsvpStatus: guestDoc.rsvpStatus,
          attendeeCount: guestDoc.attendeeCount,
          guestMessage: guestDoc.guestMessage,
        };
      }
    }

    const html = await TemplateManager.renderWeddingWebsite(wedding, template, guestInfo);
    if (wedding.settings?.shagunEnabled && !html.includes("mangal-shagun-section")) {
      console.warn("Shagun enabled but section not injected for:", slug);
    }

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
      },
    });
  } catch (err: any) {
    console.error("Template rendering error:", err);
    return new NextResponse(`Rendering error: ${err.message}`, {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
