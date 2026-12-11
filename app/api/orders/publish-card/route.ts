import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import Wedding from "@/models/Wedding";
import WeddingEvent from "@/models/WeddingEvent";
import InvitationTemplate from "@/models/InvitationTemplate";
import { getAuthUser } from "@/lib/auth";

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveEventType(
  name: string
): "Haldi" | "Mehendi" | "Sangeet" | "Wedding" | "Reception" | "Engagement" | "Custom" {
  const lower = name.toLowerCase();
  if (lower.includes("haldi")) return "Haldi";
  if (lower.includes("mehendi") || lower.includes("mehndi")) return "Mehendi";
  if (lower.includes("sangeet")) return "Sangeet";
  if (lower.includes("reception")) return "Reception";
  if (lower.includes("engagement") || lower.includes("roka") || lower.includes("ring")) {
    return "Engagement";
  }
  if (lower.includes("wedding") || lower.includes("vivah") || lower.includes("phera")) {
    return "Wedding";
  }
  return "Custom";
}

// POST /api/orders/publish-card - Save customized details and publish a live /w/[slug] wedding card
export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json(
        { success: false, error: "Please login to publish your wedding card." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { templateSlug, customerData } = body;

    if (!templateSlug) {
      return NextResponse.json(
        { success: false, error: "Template slug is required" },
        { status: 400 }
      );
    }

    const groomName = String(customerData?.groomName || customerData?.groom_name || "").trim();
    const brideName = String(customerData?.brideName || customerData?.bride_name || "").trim();

    if (!groomName || !brideName) {
      return NextResponse.json(
        {
          success: false,
          error: "Kripya Basic Information me Groom aur Bride dono ka naam enter karein.",
        },
        { status: 400 }
      );
    }

    await dbConnect();

    // Verify user has purchased this template
    const account = await Customer.findById(auth.userId).select("email").lean();
    const matchConditions: Record<string, unknown>[] = [{ customerId: auth.userId }];
    if (
      account?.email &&
      !account.email.endsWith("@guest.mangalpatrika.in") &&
      !account.email.endsWith("@guest.Mangal Patrika.in")
    ) {
      matchConditions.push({ "customer.email": account.email.toLowerCase().trim() });
    }

    const paidOrder = await Order.findOne({
      templateSlug: String(templateSlug).trim(),
      status: "paid",
      $or: matchConditions,
    }).lean();

    if (!paidOrder) {
      return NextResponse.json(
        {
          success: false,
          error: "Is template ko publish karne ke liye pehle purchase karna zaroori hai.",
        },
        { status: 403 }
      );
    }

    const templateDoc = await InvitationTemplate.findOne({
      slug: String(templateSlug).trim(),
    })
      .select("_id name")
      .lean();

    const eventsList = Array.isArray(customerData?.events) ? customerData.events : [];
    const firstEvent = eventsList[0];
    const parsedDate = firstEvent?.date ? new Date(firstEvent.date) : new Date();
    const weddingDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
    const venue = String(firstEvent?.venue || "Wedding Venue").trim() || "Wedding Venue";
    const title = `${brideName} & ${groomName} Wedding`;

    // Check if user already has a wedding for this template
    let wedding = await Wedding.findOne({
      customerId: auth.userId,
      ...(templateDoc?._id ? { templateId: templateDoc._id } : {}),
    });

    if (wedding) {
      wedding.title = title;
      wedding.brideName = brideName;
      wedding.groomName = groomName;
      wedding.weddingDate = weddingDate;
      wedding.venue = venue;
      wedding.status = "published";
      wedding.templateContent = customerData || {};
      if (customerData?.rsvp?.message) {
        wedding.familyMessage = String(customerData.rsvp.message);
      }
      if (customerData?.rsvp && typeof customerData.rsvp.enabled === "boolean") {
        wedding.settings = {
          ...(wedding.settings || {}),
          allowPublicRsvp: customerData.rsvp.enabled,
          showHeadcount: wedding.settings?.showHeadcount ?? true,
          notifyOnRsvp: wedding.settings?.notifyOnRsvp ?? true,
        };
      }
      await wedding.save();
    } else {
      const side = String(customerData?.side || "groom").toLowerCase().trim();
      let baseSlug =
        side === "bride"
          ? generateSlug(`${brideName}-weds-${groomName}`)
          : generateSlug(`${groomName}-weds-${brideName}`);
      if (!baseSlug) baseSlug = `wedding-${Date.now()}`;

      let uniqueSlug = baseSlug;
      let counter = 1;
      while (await Wedding.exists({ slug: uniqueSlug })) {
        uniqueSlug = `${baseSlug}-${counter++}`;
      }

      wedding = await Wedding.create({
        customerId: auth.userId,
        title,
        brideName,
        groomName,
        weddingDate,
        venue,
        city: "India",
        slug: uniqueSlug,
        status: "published",
        templateId: templateDoc?._id || undefined,
        templateContent: customerData || {},
        familyMessage: customerData?.rsvp?.message
          ? String(customerData.rsvp.message)
          : undefined,
        settings: {
          allowPublicRsvp: customerData?.rsvp?.enabled !== false,
          showHeadcount: true,
          notifyOnRsvp: true,
        },
      });
    }

    // Sync events if provided
    if (eventsList.length > 0) {
      await WeddingEvent.deleteMany({ weddingId: wedding._id });
      const eventDocs = eventsList
        .filter((ev: any) => ev && ev.name)
        .map((ev: any, idx: number) => {
          const evDate = ev.date ? new Date(ev.date) : weddingDate;
          const evName = String(ev.name).trim();
          return {
            weddingId: wedding!._id,
            customerId: auth.userId,
            eventType: resolveEventType(evName),
            title: evName,
            date: isNaN(evDate.getTime()) ? weddingDate : evDate,
            startTime: String(ev.time || "07:00 PM").trim(),
            venueName: String(ev.venue || venue).trim(),
            mapUrl: ev.mapLink ? String(ev.mapLink).trim() : undefined,
            order: idx,
          };
        });
      if (eventDocs.length > 0) {
        await WeddingEvent.insertMany(eventDocs);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Aapka wedding card live publish ho gaya hai!",
      wedding: {
        _id: wedding._id,
        slug: wedding.slug,
        title: wedding.title,
        status: wedding.status,
      },
      liveUrl: `/w/${wedding.slug}`,
    });
  } catch (error: unknown) {
    console.error("Publish Card Error:", error);
    const message = error instanceof Error ? error.message : "Failed to publish wedding card";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
