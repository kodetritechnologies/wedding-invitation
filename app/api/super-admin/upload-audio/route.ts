import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/api-guard";
import { saveUploadedAudio } from "@/lib/audioUpload";

export async function POST(req: NextRequest) {
  return requireSuperAdmin(req, async () => {
    try {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No audio file provided." },
          { status: 400 }
        );
      }

      const saved = await saveUploadedAudio(file, "default");
      return NextResponse.json({
        success: true,
        ...saved,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to upload audio";
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }
  });
}
