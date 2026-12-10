import path from "path";
import AdmZip from "adm-zip";
import { TemplateManifest, ValidationResult } from "../types";
import { validateTemplateZip } from "../validators/ZipValidator";
import { convertImageBufferToWebp } from "@/lib/imageUpload";

const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".ico"]);
const FONT_EXTS = new Set([".woff", ".woff2", ".ttf", ".otf", ".eot"]);
const MEDIA_EXTS = new Set([".mp3", ".wav", ".ogg", ".mp4", ".webm"]);
const CODE_EXTS = new Set([".html", ".htm", ".css", ".js"]);

export interface ConvertedTemplateResult {
  name: string;
  slug: string;
  description: string;
  manifest: TemplateManifest;
  validation: ValidationResult;
  zipBase64: string;
  zipSizeBytes: number;
  thumbnailBase64: string | null;
  thumbnailMimeType: string | null;
  thumbnailWarning?: string;
  fileList: string[];
  warnings: string[];
}

interface ExtractedSource {
  codeFiles: { originalPath: string; targetPath: string; content: string }[];
  binaryAssets: { originalPath: string; targetPath: string; buffer: Buffer }[];
}

function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || `theme-${Date.now()}`
  );
}

function flattenEntries(zip: AdmZip) {
  const entries = zip
    .getEntries()
    .filter((e) => !e.isDirectory)
    .filter((e) => {
      const p = e.entryName.replace(/\\/g, "/");
      return !p.startsWith("__MACOSX/") && !p.endsWith("/.DS_Store") && p !== ".DS_Store";
    });

  if (entries.length === 0) {
    throw new Error("Uploaded ZIP archive is empty.");
  }

  let commonPrefix = "";
  const firstSlashIdx = entries[0].entryName.replace(/\\/g, "/").indexOf("/");
  if (firstSlashIdx !== -1) {
    const potentialPrefix = entries[0].entryName.replace(/\\/g, "/").substring(0, firstSlashIdx + 1);
    const allShare = entries.every((e) =>
      e.entryName.replace(/\\/g, "/").startsWith(potentialPrefix)
    );
    if (allShare) commonPrefix = potentialPrefix;
  }

  return entries.map((e) => {
    let rel = e.entryName.replace(/\\/g, "/");
    if (commonPrefix && rel.startsWith(commonPrefix)) {
      rel = rel.substring(commonPrefix.length);
    }
    return { rel, entry: e };
  });
}

function extractSourceFiles(zipBuffer: Buffer): ExtractedSource {
  const zip = new AdmZip(zipBuffer);
  const items = flattenEntries(zip);

  const codeFiles: ExtractedSource["codeFiles"] = [];
  const binaryAssets: ExtractedSource["binaryAssets"] = [];
  const usedTargets = new Set<string>();

  const uniqueTarget = (desired: string) => {
    if (!usedTargets.has(desired)) {
      usedTargets.add(desired);
      return desired;
    }
    const ext = path.extname(desired);
    const base = desired.slice(0, -ext.length);
    let i = 2;
    while (usedTargets.has(`${base}-${i}${ext}`)) i++;
    const finalPath = `${base}-${i}${ext}`;
    usedTargets.add(finalPath);
    return finalPath;
  };

  for (const { rel, entry } of items) {
    if (rel.includes("..") || rel.startsWith("/")) continue;
    const ext = path.extname(rel).toLowerCase();
    const baseName = path.basename(rel);

    if (CODE_EXTS.has(ext)) {
      let targetPath = rel;
      if (ext === ".html" || ext === ".htm") {
        targetPath = uniqueTarget(baseName);
      } else if (rel.includes("/")) {
        targetPath = uniqueTarget(rel);
      } else if (ext === ".css") {
        targetPath = uniqueTarget(`assets/style/${baseName}`);
      } else if (ext === ".js") {
        targetPath = uniqueTarget(`assets/script/${baseName}`);
      }
      codeFiles.push({
        originalPath: rel,
        targetPath,
        content: entry.getData().toString("utf-8"),
      });
    } else if (IMAGE_EXTS.has(ext)) {
      const targetPath = rel.includes("/")
        ? uniqueTarget(rel)
        : uniqueTarget(`assets/images/${baseName}`);
      binaryAssets.push({
        originalPath: rel,
        targetPath,
        buffer: entry.getData(),
      });
    } else if (FONT_EXTS.has(ext)) {
      const targetPath = rel.includes("/")
        ? uniqueTarget(rel)
        : uniqueTarget(`assets/fonts/${baseName}`);
      binaryAssets.push({
        originalPath: rel,
        targetPath,
        buffer: entry.getData(),
      });
    } else if (MEDIA_EXTS.has(ext)) {
      const targetPath = rel.includes("/")
        ? uniqueTarget(rel)
        : uniqueTarget(`assets/media/${baseName}`);
      binaryAssets.push({
        originalPath: rel,
        targetPath,
        buffer: entry.getData(),
      });
    }
  }

  const hasIndexHtml = codeFiles.some((f) => f.targetPath.toLowerCase() === "index.html");
  if (!hasIndexHtml) {
    const firstHtml = codeFiles.find((f) => {
      const lower = f.targetPath.toLowerCase();
      return lower.endsWith(".html") || lower.endsWith(".htm");
    });
    if (firstHtml) {
      firstHtml.targetPath = "index.html";
    } else {
      throw new Error("Uploaded package must contain an HTML file (e.g. index.html).");
    }
  }

  // Extract large inline base64 images from HTML/CSS into binaryAssets so
  // prompt truncation (60k chars) doesn't cut off the template body.
  let embeddedCounter = 1;
  const dataUriRegex =
    /data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,([A-Za-z0-9+/=\s]+)/gi;

  for (const file of codeFiles) {
    const isCss = file.targetPath.toLowerCase().startsWith("assets/style/");
    file.content = file.content.replace(dataUriRegex, (_match, rawType: string, b64: string) => {
      const normalized = rawType.toLowerCase();
      const ext =
        normalized === "jpeg" ? "jpg" : normalized === "svg+xml" ? "svg" : normalized;
      const targetPath = uniqueTarget(`assets/images/embedded-${embeddedCounter++}.${ext}`);
      const cleanBase64 = b64.replace(/\s+/g, "");
      binaryAssets.push({
        originalPath: targetPath,
        targetPath,
        buffer: Buffer.from(cleanBase64, "base64"),
      });
      return isCss ? `../images/${path.basename(targetPath)}` : targetPath;
    });
  }

  return { codeFiles, binaryAssets };
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 1,
  timeoutMs = 90000
): Promise<Response> {
  let lastRes: Response | null = null;
  let lastErr: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);
      if (res.ok || !RETRYABLE_STATUS.has(res.status) || attempt === maxRetries) {
        return res;
      }
      lastRes = res;
    } catch (err: any) {
      clearTimeout(timer);
      lastErr = err;
      // Don't retry an aborted/timed-out request on the same model; fall back immediately.
      if (err?.name === "AbortError" || attempt === maxRetries) {
        throw err;
      }
    }
    await sleep(1500 * (attempt + 1));
  }
  if (lastRes) return lastRes;
  throw lastErr;
}

async function discoverAvailableModels(apiKey: string): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models: any[] = data?.models || [];
    return models
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent") &&
          typeof m.name === "string" &&
          m.name.includes("gemini") &&
          !m.name.includes("embedding") &&
          !m.name.includes("tts") &&
          !m.name.includes("image")
      )
      .map((m) => m.name.replace(/^models\//, ""));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiConversion(
  apiKey: string,
  source: ExtractedSource,
  category: string
): Promise<{
  name: string;
  slug: string;
  description: string;
  thumbnailPrompt: string;
  manifest: TemplateManifest;
  replacements?: { find: string; replace: string }[];
  files?: { path: string; content: string }[];
}> {
  const envModel = process.env.GEMINI_TEXT_MODEL?.trim();
  const preferredDefaults = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
  ];

  const discovered = await discoverAvailableModels(apiKey);
  const discoveredSet = new Set(discovered);

  // Filter default fallbacks to models actually available to this API key (if discovery succeeded),
  // and append any other discovered flash/pro models as additional fallbacks.
  const validDefaults =
    discoveredSet.size > 0
      ? preferredDefaults.filter((m) => discoveredSet.has(m))
      : preferredDefaults;
  const extraDiscovered = discovered.filter(
    (m) =>
      !validDefaults.includes(m) &&
      (m.includes("flash") || m.includes("pro")) &&
      !m.includes("thinking") &&
      !m.includes("live")
  );

  const candidateModels = Array.from(
    new Set(
      [envModel, ...validDefaults, ...extraDiscovered].filter(
        (m): m is string => Boolean(m && m.trim())
      )
    )
  ).slice(0, 8);

  const assetMap = [
    ...source.codeFiles.map((f) => `${f.originalPath} -> ${f.targetPath}`),
    ...source.binaryAssets.map((a) => `${a.originalPath} -> ${a.targetPath}`),
  ].join("\n");

  const htmlFiles = source.codeFiles.filter(
    (f) => f.targetPath.endsWith(".html") || f.targetPath.endsWith(".htm")
  );
  const codeBundle = htmlFiles
    .map(
      (f) =>
        `--- FILE: ${f.originalPath} (TARGET: ${f.targetPath}) ---\n${f.content.slice(0, 120000)}`
    )
    .join("\n\n");

  const systemInstruction = `You are an expert template analyzer for a Next.js Wedding & Event Invitation platform.
Analyze the provided HTML template and return manifest metadata plus exact text replacements so we can inject {{placeholder}} tokens into the original HTML WITHOUT losing any markup, styles, or scripts.

1. MANIFEST.JSON FORMAT:
   - name: Luxury, memorable template title (e.g. "Royal Palace – Mangal Patrika")
   - description: Concise 1-2 sentence marketing description.
   - category: "${category}"
   - entry: "index.html"
   - version: "1.0.0"
   - customerFields: Array of { key, label, type, required, placeholder, defaultValue }.
     - key MUST match /^[a-zA-Z0-9_-]+$/
     - Allowed types: text, textarea, date, time, number, email, phone, url, image, gallery, audio, boolean, select, multi-select, repeater.
     - Always preserve the original template's exact sample values as defaultValue!
   - designSettings: Array of { key, label, type, default }.
     - Allowed types: color, font, text, image, select, number.
     - Include primaryColor, accentColor, backgroundColor, textColor matching the template's actual color palette.

2. EXACT PLACEHOLDER REPLACEMENTS ("replacements"):
   - Return an array of { "find": "exact substring from HTML", "replace": "{{key}}" } for couple names, parent names, wedding venue, quote text, etc.
   - Each "find" MUST be an exact, unambiguous text string present in the HTML (do NOT include HTML tags unless needed for uniqueness; do NOT replace CSS classes, URLs, or JS identifiers).
   - Do NOT return the full HTML in "files" — we will apply "replacements" directly to the original HTML so 100% of the design and scripts are preserved intact.

3. THUMBNAIL PROMPT:
   - Write a rich 16:9 luxury editorial product photography prompt for generating a showcase thumbnail showing a smartphone & matching printed invitation card reflecting this exact template's colors, florals, and aesthetic (no watermarks, no prices).

Return ONLY valid JSON matching:
{
  "name": "string",
  "slug": "string",
  "description": "string",
  "thumbnailPrompt": "string",
  "manifest": { "name": "string", "description": "string", "category": "string", "entry": "index.html", "version": "1.0.0", "customerFields": [], "designSettings": [] },
  "replacements": [ { "find": "exact sample text", "replace": "{{key}}" } ]
}`;

  const baseRequest = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Asset Path Mapping:\n${assetMap}\n\nHTML Files:\n${codeBundle}`,
          },
        ],
      },
    ],
  };

  let data: any = null;
  let lastError = "";
  const modelErrors: string[] = [];
  let fatalAuthError: Error | null = null;
  const deadlineMs = Date.now() + 240_000;

  for (const model of candidateModels) {
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 15_000) {
      modelErrors.push(`(${model}): Skipped due to overall conversion time budget`);
      break;
    }
    const perModelTimeoutMs = Math.min(75_000, remainingMs);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const supportsZeroThinking = model.includes("2.5-flash");
    const payload = JSON.stringify({
      ...baseRequest,
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
        ...(supportsZeroThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    });

    try {
      const res = await fetchWithRetry(
        endpoint,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
        },
        1,
        perModelTimeoutMs
      );

      if (res.ok) {
        data = await res.json();
        break;
      }

      const errText = await res.text();
      lastError = `(${model} - ${res.status}): ${errText.slice(0, 220)}`;
      modelErrors.push(lastError);
      if (res.status === 401 || res.status === 403) {
        fatalAuthError = new Error(
          `Invalid or unauthorized GEMINI_API_KEY in .env (${res.status}). Please update GEMINI_API_KEY with a valid Google AI Studio key and restart the server.`
        );
        break;
      }
      if (!RETRYABLE_STATUS.has(res.status) && res.status !== 404 && res.status !== 400) {
        fatalAuthError = new Error(`Gemini API conversion failed ${lastError}`);
        break;
      }
    } catch (err: any) {
      lastError = `(${model}): ${err?.name === "AbortError" ? `Request timed out after ${Math.round(perModelTimeoutMs / 1000)}s` : err?.message || "Network error"}`;
      modelErrors.push(lastError);
    }
  }

  if (fatalAuthError) {
    throw fatalAuthError;
  }

  if (!data) {
    throw new Error(
      `Gemini API is temporarily busy across fallback models. Please try again in a few seconds. Errors: ${modelErrors.join(" | ")}`
    );
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini API returned an empty response.");
  }

  const parsed = JSON.parse(rawText);
  if (!parsed.manifest) {
    throw new Error("Gemini response did not include a valid manifest.");
  }

  return parsed;
}

async function generateThumbnailWithGemini(
  apiKey: string,
  prompt: string
): Promise<{ base64: string; mimeType: string } | { warning: string }> {
  // 1. Try gemini-2.5-flash-image first (fast, widely available)
  try {
    const res = await fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      },
      0,
      25000
    );

    if (res.ok) {
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p: any) => p.inlineData?.data);
      if (imgPart) {
        return {
          base64: imgPart.inlineData.data,
          mimeType: imgPart.inlineData.mimeType || "image/png",
        };
      }
    }
  } catch {
    // Fall through to Imagen fallback
  }

  // 2. Fallback to Imagen if configured
  const imagenModel = process.env.GEMINI_IMAGE_MODEL || "imagen-3.0-generate-002";
  try {
    const res = await fetchWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${imagenModel}:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: "16:9" },
        }),
      },
      0,
      20000
    );

    if (res.ok) {
      const data = await res.json();
      const pred = data?.predictions?.[0];
      if (pred?.bytesBase64Encoded) {
        return {
          base64: pred.bytesBase64Encoded,
          mimeType: pred.mimeType || "image/jpeg",
        };
      }
    }
  } catch {
    // Handled below
  }

  return {
    warning:
      "Thumbnail could not be generated automatically with the current Gemini API key/model access, but the converted template ZIP is ready.",
  };
}

export async function convertTemplateZipWithGemini(
  zipBuffer: Buffer,
  options: { category?: string } = {}
): Promise<ConvertedTemplateResult> {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured in .env. Please add your Gemini API key and restart the server."
    );
  }

  const category = options.category || "wedding";
  const source = extractSourceFiles(zipBuffer);

  const aiResult = await callGeminiConversion(apiKey, source, category);

  const manifest: TemplateManifest = {
    ...aiResult.manifest,
    name: aiResult.name || aiResult.manifest.name,
    description: aiResult.description || aiResult.manifest.description,
    category: aiResult.manifest.category || category,
    entry: aiResult.manifest.entry || "index.html",
    version: aiResult.manifest.version || "1.0.0",
    customerFields: aiResult.manifest.customerFields || [],
    designSettings: aiResult.manifest.designSettings || [],
  };

  // Convert raster images in binaryAssets to WebP and track renamed paths
  const imageExtRe = /\.(png|jpe?g)$/i;
  const webpRenameMap = new Map<string, string>();
  const finalAssets: { originalPath: string; targetPath: string; buffer: Buffer }[] = [];

  for (const asset of source.binaryAssets) {
    const ext = path.posix.extname(asset.targetPath).toLowerCase();
    const baseName = path.posix.basename(asset.targetPath).toLowerCase();
    const isIcon =
      baseName.startsWith("favicon") ||
      baseName.startsWith("apple-touch-icon") ||
      baseName.startsWith("icon-");

    if (imageExtRe.test(ext) && !isIcon) {
      const { buffer: webpBuf, ext: finalExt } = await convertImageBufferToWebp(asset.buffer, ext);
      if (finalExt === ".webp") {
        const newTarget = asset.targetPath.replace(/\.(png|jpe?g)$/i, ".webp");
        webpRenameMap.set(asset.targetPath, newTarget);
        webpRenameMap.set(asset.originalPath, newTarget);
        finalAssets.push({ ...asset, targetPath: newTarget, buffer: webpBuf });
        continue;
      }
    }
    finalAssets.push(asset);
  }

  // Build path rewrite map for moved code files & converted images
  const replacements = Array.isArray(aiResult.replacements) ? aiResult.replacements : [];

  // Assemble converted ZIP preserving 100% of original HTML, CSS, and JS
  const outZip = new AdmZip();
  outZip.addFile("manifest.json", Buffer.from(JSON.stringify(manifest, null, 2), "utf-8"));

  const fileList: string[] = ["manifest.json"];

  for (const srcFile of source.codeFiles) {
    let content = srcFile.content;
    const isHtml = srcFile.targetPath.endsWith(".html") || srcFile.targetPath.endsWith(".htm");
    const isCss = srcFile.targetPath.endsWith(".css");

    if (isHtml) {
      // Fix broken ../images/ in inline HTML styles
      content = content.replace(/\.\.\/images\//g, "assets/images/");

      // Rewrite any moved code file paths (e.g. root style.css -> assets/style/style.css)
      for (const cf of source.codeFiles) {
        if (cf.originalPath !== cf.targetPath) {
          content = content.split(cf.originalPath).join(cf.targetPath);
        }
      }

      // Rewrite converted image paths to .webp
      for (const [oldPath, newPath] of webpRenameMap.entries()) {
        content = content.split(oldPath).join(newPath);
        const oldBase = path.posix.basename(oldPath);
        const newBase = path.posix.basename(newPath);
        if (oldBase !== newBase) {
          content = content.split(oldBase).join(newBase);
        }
      }

      // Apply Gemini placeholder replacements safely
      for (const rep of replacements) {
        if (rep?.find && rep?.replace && rep.find.length >= 2) {
          content = content.split(rep.find).join(rep.replace);
        }
      }
    } else if (isCss) {
      // Rewrite converted image paths in CSS to .webp
      for (const [oldPath, newPath] of webpRenameMap.entries()) {
        const oldBase = path.posix.basename(oldPath);
        const newBase = path.posix.basename(newPath);
        if (oldBase !== newBase) {
          content = content.split(oldBase).join(newBase);
        }
      }
    }

    outZip.addFile(srcFile.targetPath, Buffer.from(content, "utf-8"));
    fileList.push(srcFile.targetPath);
  }

  for (const asset of finalAssets) {
    outZip.addFile(asset.targetPath, asset.buffer);
    fileList.push(asset.targetPath);
  }

  const outBuffer = outZip.toBuffer();
  const validation = validateTemplateZip(outBuffer);

  const thumbResult = await generateThumbnailWithGemini(
    apiKey,
    aiResult.thumbnailPrompt ||
      `Luxury 16:9 editorial flat-lay product photography of a smartphone and matching printed Indian wedding invitation card for "${manifest.name}", soft warm lighting, no watermarks or text prices.`
  );

  const warnings = [...validation.warnings];
  let thumbnailBase64: string | null = null;
  let thumbnailMimeType: string | null = null;
  let thumbnailWarning: string | undefined;

  if ("warning" in thumbResult) {
    thumbnailWarning = thumbResult.warning;
    warnings.push(thumbResult.warning);
  } else {
    thumbnailBase64 = thumbResult.base64;
    thumbnailMimeType = thumbResult.mimeType;
  }

  return {
    name: manifest.name,
    slug: sanitizeSlug(aiResult.slug || manifest.name),
    description: manifest.description || "",
    manifest,
    validation,
    zipBase64: outBuffer.toString("base64"),
    zipSizeBytes: outBuffer.length,
    thumbnailBase64,
    thumbnailMimeType,
    thumbnailWarning,
    fileList: fileList.sort(),
    warnings,
  };
}
