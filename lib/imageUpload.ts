import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const RASTER_TO_WEBP_EXTS = new Set([".png", ".jpg", ".jpeg", ".avif", ".gif", ".tiff", ".bmp"]);
const TEMPLATE_CONVERT_EXTS = new Set([".png", ".jpg", ".jpeg"]);
const TEXT_EXTS = new Set([".html", ".htm", ".css"]);

/**
 * Converts an uploaded raster image buffer to WebP using sharp.
 * Vector SVGs are preserved as-is.
 */
export async function convertImageBufferToWebp(
  buffer: Buffer,
  originalExt: string,
  quality = 82,
  maxWidth?: number
): Promise<{ buffer: Buffer; ext: string }> {
  const ext = originalExt.toLowerCase();
  if (ext === ".svg") {
    return { buffer, ext: ".svg" };
  }

  if (!RASTER_TO_WEBP_EXTS.has(ext) && ext !== ".webp") {
    return { buffer, ext };
  }

  try {
    let pipeline = sharp(buffer);
    if (maxWidth && maxWidth > 0) {
      pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
    }
    const webpBuffer = await pipeline
      .webp({ quality, effort: 4 })
      .toBuffer();
    return { buffer: webpBuffer, ext: ".webp" };
  } catch (err) {
    console.warn("WebP conversion failed, keeping original image:", err);
    return { buffer, ext };
  }
}

async function walkDir(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkDir(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

/**
 * Converts extracted template raster images (.png/.jpg/.jpeg) to .webp
 * and updates references in extracted HTML/CSS files.
 */
export async function convertTemplateAssetsToWebp(targetDir: string): Promise<void> {
  const allFiles = await walkDir(targetDir);
  const convertedSet = new Set<string>();

  for (const file of allFiles) {
    const ext = path.extname(file).toLowerCase();
    const baseName = path.basename(file).toLowerCase();
    if (!TEMPLATE_CONVERT_EXTS.has(ext)) continue;
    if (
      baseName.startsWith("favicon") ||
      baseName.startsWith("apple-touch-icon") ||
      baseName.startsWith("icon-")
    ) {
      continue;
    }

    const parsed = path.parse(file);
    const outPath = path.join(parsed.dir, `${parsed.name}.webp`);

    try {
      await sharp(file).webp({ quality: 82, effort: 4 }).toFile(outPath);
      await fs.unlink(file);
      convertedSet.add(path.normalize(outPath));
    } catch (err) {
      console.warn(`Skipping WebP conversion for ${file}:`, err);
    }
  }

  if (convertedSet.size === 0) return;

  const textFiles = allFiles.filter((f) => TEXT_EXTS.has(path.extname(f).toLowerCase()));
  for (const textFile of textFiles) {
    const orig = await fs.readFile(textFile, "utf-8");
    const fileDir = path.dirname(textFile);

    const updated = orig.replace(
      /([A-Za-z0-9_./\-\s%]+?)\.(png|jpe?g)(?=[\s"'`)\],;?#]|$)/gi,
      (match, base, _ext, offset, str) => {
        const before = str.slice(Math.max(0, offset - 30), offset);
        if (/https?:\/\/[^\s"'`()]*$/i.test(before) || /^https?:\/\//i.test(match)) {
          return match;
        }
        const webpRel = `${base}.webp`;
        const resolved = path.normalize(path.resolve(fileDir, webpRel));
        if (convertedSet.has(resolved)) {
          return webpRel;
        }
        return match;
      }
    );

    if (updated !== orig) {
      await fs.writeFile(textFile, updated, "utf-8");
    }
  }
}
