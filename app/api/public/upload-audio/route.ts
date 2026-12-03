import { NextRequest, NextResponse } from "next/server";
import { saveUploadedAudio } from "@/lib/audioUpload";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No audio file provided." },
        { status: 400 }
      );
    }

    const saved = await saveUploadedAudio(file, "custom");
    return NextResponse.json({
      success: true,
      ...saved,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to upload audio";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
