import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Testimonial from "@/models/Testimonial";
import { CACHE_KEYS, redisDel } from "@/lib/redis";
import { requireAdmin } from "@/lib/api-guard";

// GET all testimonials (both active and inactive) for Super Admin
export async function GET(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();
      const testimonials = await Testimonial.find()
        .sort({ createdAt: -1 })
        .lean();

      return NextResponse.json({
        success: true,
        testimonials,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load testimonials";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}

// POST create new testimonial
export async function POST(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      const body = await req.json();
      const { name, role, city, rating, message, avatarUrl, status } = body;

      if (!name || !message) {
        return NextResponse.json(
          { success: false, error: "Name and testimonial message are required" },
          { status: 400 }
        );
      }

      await dbConnect();

      const testimonial = await Testimonial.create({
        name,
        role: role || "Happy Couple",
        city: city || "Indore, MP",
        rating: Number(rating) || 5,
        message,
        avatarUrl: avatarUrl || "",
        status: status || "active",
      });

      await redisDel(CACHE_KEYS.publicTestimonials);

      return NextResponse.json({
        success: true,
        message: "Testimonial created successfully",
        testimonial,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create testimonial";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
