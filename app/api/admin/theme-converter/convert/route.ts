import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/api-guard";
import { convertTemplateZipWithGemini } from "@/lib/template-engine/core/ThemeConverter";

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  return requireSuperAdmin(req, async () => {
    const configured = Boolean((process.env.GEMINI_API_KEY || "").trim());
    return NextResponse.json({
      success: true,
      configured,
    });
  });
}

export async function POST(req: NextRequest) {
  return requireSuperAdmin(req, async () => {
    try {
      const apiKey = (process.env.GEMINI_API_KEY || "").trim();
      if (!apiKey) {
        return NextResponse.json(
          {
            success: false,
            error:
              "GEMINI_API_KEY is empty in .env. Please add your Gemini API key to .env and restart the server.",
          },
          { status: 400 }
        );
      }

      const formData = await req.formData();
      const file = formData.get("file") as File | null;
      const category = (formData.get("category") as string | null) || "wedding";

      if (!file) {
        return NextResponse.json(
          { success: false, error: "Please upload a .zip template file." },
          { status: 400 }
        );
      }

      if (!file.name.toLowerCase().endsWith(".zip")) {
        return NextResponse.json(
          { success: false, error: "Only .zip archive files are supported." },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await convertTemplateZipWithGemini(buffer, { category });

      return NextResponse.json({
        success: true,
        result,
      });
    } catch (err: any) {
      console.error("Theme converter error:", err);
      return NextResponse.json(
        { success: false, error: err.message || "Failed to convert template ZIP" },
        { status: 500 }
      );
    }
  });
}
