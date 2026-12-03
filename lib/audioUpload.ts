import fs from "fs/promises";
import path from "path";

const ALLOWED_AUDIO_EXTENSIONS = [".mp3", ".wav", ".m4a", ".ogg", ".aac"];
const MAX_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

export interface SavedAudioResult {
  fileName: string;
  fileUrl: string;
}

/**
 * Validates and saves an uploaded audio File into public/uploads/music.
 */
export async function saveUploadedAudio(
  file: File,
  prefix: "default" | "custom" = "custom"
): Promise<SavedAudioResult> {
  const ext = path.extname(file.name).toLowerCase();
  const isAudioMime = file.type.startsWith("audio/");

  if (!ALLOWED_AUDIO_EXTENSIONS.includes(ext) && !isAudioMime) {
    throw new Error("Invalid audio format. Supported: MP3, WAV, M4A, OGG, AAC.");
  }

  if (file.size > MAX_AUDIO_BYTES) {
    throw new Error("Audio file size exceeds the 15MB limit.");
  }

  const resolvedExt = ALLOWED_AUDIO_EXTENSIONS.includes(ext) ? ext : ".mp3";
  const uploadsDir = path.join(process.cwd(), "public", "uploads", "music");
  await fs.mkdir(uploadsDir, { recursive: true });

  const baseName = path
    .basename(file.name, path.extname(file.name))
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40) || "music";

  const filename = `${prefix}-${baseName}-${Date.now()}${resolvedExt}`;
  const filePath = path.join(uploadsDir, filename);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(filePath, Buffer.from(arrayBuffer));

  return {
    fileName: file.name,
    fileUrl: `/uploads/music/${filename}`,
  };
}
