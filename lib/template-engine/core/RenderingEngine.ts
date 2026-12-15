import fs from "fs/promises";
import path from "path";
import { TemplateManifest } from "../types";
import { resolvePlaceholders } from "./PlaceholderResolver";
import { injectDesignSettingsIntoHtml } from "./DesignSettingsManager";

export interface RenderTemplateOptions {
  templateSlug: string;
  templateRootPath: string; // absolute directory path on disk
  manifest: TemplateManifest;
  designSettingsOverrides?: Record<string, any>;
  customerData: Record<string, any>;
  publicAssetPrefix?: string; // e.g. "/templates/royal-wedding"
  baseUrl?: string;
}

/**
 * Rewrites relative paths in HTML attributes (src, href, poster) to point to the public template asset path.
 * Leaves absolute URLs (http, https, //, /) and in-page hashes (#) untouched.
 */
export function rewriteAssetUrls(html: string, assetPrefix: string): string {
  if (!assetPrefix) return html;
  const cleanPrefix = assetPrefix.endsWith("/") ? assetPrefix.slice(0, -1) : assetPrefix;

  // 1. Handle href="..." and src="..."
  const rewritten = html.replace(
    /\b(href|src|poster)\s*=\s*(["'])(?!https?:\/\/|\/\/|\/|#|data:|mailto:|tel:)(.*?)\2/gi,
    (_match, attr, quote, relPath) => {
      const trimmed = relPath.trim();
      // Skip empty values, dynamic placeholders ({{...}} / ${...}), and JS string concatenations (' + ... / " + ...)
      if (
        !trimmed ||
        trimmed.startsWith("{{") ||
        trimmed.startsWith("${") ||
        /^['"+]/.test(trimmed) ||
        /['"]\s*\+|\+\s*['"]/.test(trimmed)
      ) {
        return _match;
      }
      const cleanRel = trimmed.startsWith("./") ? trimmed.substring(2) : trimmed;
      return `${attr}=${quote}${cleanPrefix}/${cleanRel}${quote}`;
    }
  );

  // 2. Handle url('...') in inline styles (avoid matching JS identifiers like fooUrl(url) or JS string concatenation)
  return rewritten.replace(
    /(?<![a-zA-Z0-9_-])url\(\s*(["']?)(?!https?:\/\/|\/\/|\/|#|data:)([^)"'+]+)\1\s*\)/gi,
    (_match, quote, relPath) => {
      const trimmed = relPath.trim();
      if (!trimmed || /[()]/.test(trimmed)) return _match;
      const cleanRel = trimmed.startsWith("./") ? trimmed.substring(2) : trimmed;
      return `url(${quote}${cleanPrefix}/${cleanRel}${quote})`;
    }
  );
}

/**
 * Core function that renders a personalized wedding template into standalone HTML.
 */
export async function renderTemplateHtml(options: RenderTemplateOptions): Promise<string> {
  const {
    templateSlug,
    templateRootPath,
    manifest,
    designSettingsOverrides = {},
    customerData,
    publicAssetPrefix = `/templates/${templateSlug}`,
  } = options;

  const entryFileName = manifest.entry || "index.html";
  let entryFilePath = path.join(/*turbopackIgnore: true*/ templateRootPath, entryFileName);

  let rawHtml: string;
  try {
    rawHtml = await fs.readFile(/*turbopackIgnore: true*/ entryFilePath, "utf-8");
  } catch {
    // Try fallback path in public/templates/<slug>
    const altPath = path.join(process.cwd(), "public", "templates", templateSlug, entryFileName);
    try {
      rawHtml = await fs.readFile(/*turbopackIgnore: true*/ altPath, "utf-8");
      entryFilePath = altPath;
    } catch {
      // Graceful fallback invitation HTML template
      rawHtml = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>{{groomName}} &amp; {{brideName}} Wedding</title>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,400&family=Yatra+One&display=swap" rel="stylesheet">
  <style>
    :root {
      --background-color: #3b0914;
      --primary-color: #d4af37;
      --text-color: #fbf8f2;
      --heading-font: 'Playfair Display', serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--background-color);
      color: var(--text-color);
      font-family: var(--heading-font);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 24px;
    }
    .card {
      border: 2px solid var(--primary-color);
      border-radius: 24px;
      padding: 32px 24px;
      max-width: 420px;
      width: 100%;
      background: rgba(0, 0, 0, 0.25);
      backdrop-filter: blur(8px);
      box-shadow: 0 10px 40px rgba(0,0,0,0.4);
    }
    .shlok { color: var(--primary-color); font-size: 13px; font-weight: bold; margin-bottom: 16px; letter-spacing: 2px; }
    .names { font-size: 28px; font-weight: bold; color: var(--text-color); margin-bottom: 12px; }
    .amp { color: var(--primary-color); font-family: 'Cinzel', serif; margin: 0 8px; }
    .details { font-size: 14px; opacity: 0.9; margin-top: 16px; line-height: 1.6; }
    .badge { display: inline-block; margin-top: 20px; padding: 6px 16px; border: 1px solid var(--primary-color); border-radius: 9999px; font-size: 12px; color: var(--primary-color); }
  </style>
</head>
<body>
  <div class="card">
    <div class="shlok">॥ श्री गणेशाय नमः ॥</div>
    <div class="names">{{groomName}}<span class="amp">&amp;</span>{{brideName}}</div>
    <div class="details">
      <p><strong>Date:</strong> {{weddingDate}}</p>
      <p><strong>Venue:</strong> {{venue}}, {{city}}</p>
      <p style="margin-top: 10px; font-style: italic;">{{familyMessage}}</p>
    </div>
    <div class="badge">Auspicious Wedding Invitation</div>
  </div>
</body>
</html>`;
    }
  }

  // 1. Rewrite relative asset URLs (css, js, images) to point to the public assets location
  let processedHtml = rewriteAssetUrls(rawHtml, publicAssetPrefix);

  // 2. Inject CSS Variables from active design settings into <head>
  processedHtml = injectDesignSettingsIntoHtml(
    processedHtml,
    manifest.designSettings || [],
    designSettingsOverrides
  );

  // 3. Resolve dynamic placeholders with customer-specific data.
  // In non-personalized demo mode, fall back to manifest defaults so the preview looks complete.
  // In personalized mode (customize / live), only fall back generic copy fields not in the form.
  const isPersonalizedRender = Boolean(customerData.isPersonalized || customerData.slug);
  const personalizedSafeFallbacks = new Set(["invitationMessage", "thankYouMessage"]);
  const placeholderFallbacks: Record<string, string> = {};
  if (Array.isArray(manifest.customerFields)) {
    for (const field of manifest.customerFields) {
      if (
        field?.key &&
        typeof field.defaultValue === "string" &&
        field.defaultValue.trim() &&
        (!isPersonalizedRender || personalizedSafeFallbacks.has(field.key))
      ) {
        placeholderFallbacks[field.key] = field.defaultValue;
      }
    }
  }
  processedHtml = resolvePlaceholders(processedHtml, customerData, {
    fallbacks: placeholderFallbacks,
  });

  // 4. Ensure viewport meta is present for perfect mobile responsiveness
  if (!processedHtml.includes("<meta name=\"viewport\"") && !processedHtml.includes("<meta name='viewport'")) {
    processedHtml = processedHtml.replace(
      "<head>",
      "<head>\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no\">"
    );
  }

  const backgroundMusicUrl =
    typeof customerData.backgroundMusicUrl === "string"
      ? customerData.backgroundMusicUrl.trim()
      : "";

  const safeCustomerJson = JSON.stringify({
    isPersonalized: Boolean(customerData.isPersonalized || customerData.slug),
    slug: customerData.slug || "",
    guest: customerData.guest || null,
    rsvpEnabled: customerData.rsvp?.enabled !== false,
    rsvpMessage:
      (customerData.rsvp && typeof customerData.rsvp.message === "string"
        ? customerData.rsvp.message
        : "") ||
      customerData.familyMessage ||
      "",
    shagun: customerData.shagun || { enabled: false, qrUrl: "", upiId: "", label: "Shagun & Blessings" },
    events: Array.isArray(customerData.events) ? customerData.events : [],
    couplePhotos: customerData.couplePhotos || { groomPhoto: "", bridePhoto: "" },
    galleryPhotos: Array.isArray(customerData.galleryPhotos) ? customerData.galleryPhotos : [],
    side: customerData.side === "bride" ? "bride" : "groom",
    groomName: customerData.groomName || "",
    groomShortName: customerData.groomShortName || "",
    brideName: customerData.brideName || "",
    brideShortName: customerData.brideShortName || "",
    invitationMessage: customerData.invitationMessage || "",
    thankYouMessage: customerData.thankYouMessage || "",
    groomParents: customerData.groomParents || customerData.groomParentsName || "",
    groomParentsPrefix: customerData.groomParentsPrefix || "",
    groomGrandparentsPrefix: customerData.groomGrandparentsPrefix || "",
    groomGrandparentsName:
      customerData.groomGrandparentsName ||
      customerData.groomGrandparents ||
      customerData.groomGrandParents ||
      "",
    brideParents: customerData.brideParents || customerData.brideParentsName || "",
    brideParentsPrefix: customerData.brideParentsPrefix || "",
    brideGrandparentsPrefix: customerData.brideGrandparentsPrefix || "",
    brideGrandparentsName:
      customerData.brideGrandparentsName ||
      customerData.brideGrandparents ||
      customerData.brideGrandParents ||
      "",
    weddingHashtag: customerData.weddingHashtag || customerData.hashtag || "",
    weddingDate: customerData.weddingDate || "",
    venue: customerData.venue || "",
    city: customerData.city || "",
    backgroundMusicUrl,
  }).replace(/</g, "\\u003c");
  const customerDataScript = `<script>window.__MANGAL_CUSTOMER_DATA__ = ${safeCustomerJson};</script>`;

  // 5. Inject subtle sleek scrollbars so inside preview frames it never shows chunky 17px Windows default scrollbars
  const sleekScrollbarCss = `
  ${customerDataScript}
  <style>
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.2); border-radius: 9999px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(0, 0, 0, 0.4); }
    * { scrollbar-width: thin; scrollbar-color: rgba(0, 0, 0, 0.2) transparent; }
  </style>`;

  if (processedHtml.includes("</head>")) {
    processedHtml = processedHtml.replace("</head>", `${sleekScrollbarCss}\n</head>`);
  } else if (processedHtml.includes("<body")) {
    processedHtml = processedHtml.replace("<body", `${sleekScrollbarCss}\n<body`);
  }

  // 6. Inject universal background music player only if the template doesn't already have its own <audio>
  const hasBuiltInAudio = /<audio\b/i.test(processedHtml);
  const musicMode = customerData.backgroundMusic?.mode;

  if (hasBuiltInAudio) {
    if (musicMode === "none") {
      processedHtml = processedHtml.replace(/(<audio\b[^>]*?)\s+src\s*=\s*(["']).*?\2/gi, "$1");
      if (processedHtml.includes("</head>")) {
        processedHtml = processedHtml.replace(
          "</head>",
          "<style>.im-music-toggle{display:none!important;}</style>\n</head>"
        );
      }
    } else if (backgroundMusicUrl) {
      const safeMusicUrl = backgroundMusicUrl.replace(/"/g, "&quot;");
      processedHtml = processedHtml.replace(
        /(<audio\b[^>]*?\s+src\s*=\s*)(["']).*?\2/gi,
        `$1"${safeMusicUrl}"`
      );
    }
  } else if (backgroundMusicUrl) {
    const musicPlayerSnippet = `
<style>
  #mangal-music-toggle {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 99999;
    width: 46px;
    height: 46px;
    border-radius: 9999px;
    border: 1.5px solid rgba(212, 175, 55, 0.75);
    background: rgba(24, 16, 14, 0.85);
    color: #f6d57a;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    transition: transform 0.2s ease, background 0.2s ease;
  }
  #mangal-music-toggle:hover {
    transform: scale(1.06);
    background: rgba(38, 22, 18, 0.95);
  }
  #mangal-music-toggle.is-playing {
    animation: mangalMusicPulse 2.4s infinite ease-in-out;
  }
  @keyframes mangalMusicPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(212, 175, 55, 0.45), 0 8px 24px rgba(0, 0, 0, 0.35); }
    50% { box-shadow: 0 0 0 10px rgba(212, 175, 55, 0), 0 8px 24px rgba(0, 0, 0, 0.35); }
  }
</style>
<audio id="mangal-bg-music" loop preload="none"></audio>
<button id="mangal-music-toggle" type="button" aria-label="Toggle background music" title="Play / Pause Music">
  <svg id="mangal-music-icon-play" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M9 18V5l12-2v13"></path>
    <circle cx="6" cy="18" r="3"></circle>
    <circle cx="18" cy="16" r="3"></circle>
  </svg>
  <svg id="mangal-music-icon-mute" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;">
    <path d="M11 5L6 9H2v6h4l5 4V5z"></path>
    <line x1="23" y1="9" x2="17" y2="15"></line>
    <line x1="17" y1="9" x2="23" y2="15"></line>
  </svg>
</button>
<script>
  (function () {
    var src = window.__MANGAL_CUSTOMER_DATA__ && window.__MANGAL_CUSTOMER_DATA__.backgroundMusicUrl;
    var audio = document.getElementById("mangal-bg-music");
    var btn = document.getElementById("mangal-music-toggle");
    var iconPlay = document.getElementById("mangal-music-icon-play");
    var iconMute = document.getElementById("mangal-music-icon-mute");
    if (!src || !audio || !btn) return;

    audio.src = src;
    var userPaused = false;

    function syncUi(playing) {
      if (playing) {
        btn.classList.add("is-playing");
        if (iconPlay) iconPlay.style.display = "block";
        if (iconMute) iconMute.style.display = "none";
      } else {
        btn.classList.remove("is-playing");
        if (iconPlay) iconPlay.style.display = "none";
        if (iconMute) iconMute.style.display = "block";
      }
    }

    function tryPlay() {
      if (userPaused) return;
      var p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          syncUi(true);
        }).catch(function () {
          syncUi(false);
        });
      }
    }

    function onFirstInteraction() {
      if (!userPaused && audio.paused) {
        tryPlay();
      }
      document.removeEventListener("click", onFirstInteraction);
      document.removeEventListener("touchstart", onFirstInteraction);
      document.removeEventListener("pointerdown", onFirstInteraction);
      document.removeEventListener("keydown", onFirstInteraction);
    }

    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (audio.paused) {
        userPaused = false;
        tryPlay();
      } else {
        userPaused = true;
        audio.pause();
        syncUi(false);
      }
    });

    document.addEventListener("click", onFirstInteraction, { passive: true });
    document.addEventListener("touchstart", onFirstInteraction, { passive: true });
    document.addEventListener("pointerdown", onFirstInteraction, { passive: true });
    document.addEventListener("keydown", onFirstInteraction, { passive: true });

    tryPlay();
  })();
</script>`;

    if (processedHtml.includes("</body>")) {
      processedHtml = processedHtml.replace("</body>", `${musicPlayerSnippet}\n</body>`);
    } else {
      processedHtml += musicPlayerSnippet;
    }
  }

  // 7. Inject Shagun & Blessings QR section at the end of the template when enabled in Admin
  const shagun = customerData.shagun as
    | { enabled?: boolean; qrUrl?: string; upiId?: string; label?: string }
    | undefined;
  if (shagun?.enabled && (shagun.qrUrl || shagun.upiId)) {
    const safeLabel = (shagun.label || "Shagun & Blessings")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const coupleNames = [customerData.groomName, customerData.brideName]
      .filter(Boolean)
      .join(" & ") || "Wedding Celebration";
    const upiUri = shagun.upiId
      ? `upi://pay?pa=${encodeURIComponent(shagun.upiId)}&pn=${encodeURIComponent(coupleNames)}&cu=INR`
      : "";
    const resolvedQrSrc =
      shagun.qrUrl?.trim() ||
      (upiUri
        ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUri)}`
        : "");
    const safeQrSrc = resolvedQrSrc.replace(/"/g, "&quot;");
    const safeUpiId = (shagun.upiId || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    const shagunHtml = `
<section id="mangal-shagun-section" style="padding:56px 20px;background:linear-gradient(180deg,#fffaf3 0%,#fbeee4 100%);text-align:center;font-family:'Jost',sans-serif;border-top:1px solid rgba(184,134,47,0.28);">
  <div style="max-width:440px;margin:0 auto;background:#fffdf9;border:1.5px solid #e7c9a9;border-radius:28px;padding:32px 24px;box-shadow:0 20px 48px -24px rgba(114,16,34,0.28);">
    <p style="font-family:'Great Vibes',cursive;font-size:24px;color:#b8860b;margin:0 0 6px;">With Love &amp; Gratitude</p>
    <h2 style="font-family:'Cormorant Garamond',serif;font-size:34px;font-weight:600;color:#8b3a4b;margin:0 0 10px;line-height:1.15;">${safeLabel}</h2>
    <p style="font-size:14px;color:#6c5249;margin:0 0 22px;line-height:1.5;">Your presence and blessings are the greatest gift. If you wish to send your shagun digitally, scan the QR code below.</p>
    ${
      safeQrSrc
        ? `<div style="display:inline-block;padding:12px;background:#ffffff;border:1px solid #e7c9a9;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,0.06);margin-bottom:16px;">
      <img src="${safeQrSrc}" alt="Shagun QR Code" style="width:210px;height:210px;object-fit:contain;display:block;border-radius:8px;" />
    </div>`
        : ""
    }
    ${
      safeUpiId
        ? `<p style="font-size:13px;color:#3a2a26;font-weight:600;margin:0 0 14px;">UPI ID: <span style="color:#8b3a4b;">${safeUpiId}</span></p>
    <a href="${upiUri.replace(/"/g, "&quot;")}" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 22px;border-radius:9999px;background:#721022;color:#ffffff;font-size:13px;font-weight:600;text-decoration:none;">Send Shagun via UPI App</a>`
        : ""
    }
  </div>
</section>`;

    if (processedHtml.includes("</body>")) {
      processedHtml = processedHtml.replace("</body>", `${shagunHtml}\n</body>`);
    } else {
      processedHtml += shagunHtml;
    }
  }

  // 8. Optimize media loading so templates don't eagerly download multi-MB videos/audio/offscreen images
  processedHtml = optimizeMediaLoading(processedHtml);

  return processedHtml;
}

/**
 * Downgrades eager media preloading in template HTML:
 * - <audio preload="auto"> -> preload="none" (scripts call .load()/.play() on user interaction)
 * - <video preload="auto"> -> preload="metadata" (poster shows immediately without buffering 10MB+ upfront)
 * - Below-the-fold <img> tags without loading= get loading="lazy" decoding="async"
 */
function optimizeMediaLoading(html: string): string {
  // 1. Audio tags: preload="auto" -> preload="none"
  let out = html.replace(
    /<audio\b([^>]*?)\bpreload\s*=\s*(["'])auto\2([^>]*)>/gi,
    "<audio$1preload=$2none$2$3>"
  );

  // 2. Video tags: preload="auto" -> preload="metadata"
  out = out.replace(
    /<video\b([^>]*?)\bpreload\s*=\s*(["'])auto\2([^>]*)>/gi,
    "<video$1preload=$2metadata$2$3>"
  );

  // 3. Img tags: add loading="lazy" and decoding="async" if missing (skip cover/hero poster overlays)
  out = out.replace(/<img\b([^>]*)>/gi, (match, attrs: string) => {
    if (/\bloading\s*=|poster-overlay|preloader|cover-logo/i.test(attrs)) {
      return match;
    }
    let nextAttrs = attrs;
    if (!/\bdecoding\s*=/i.test(nextAttrs)) {
      nextAttrs = ` decoding="async"${nextAttrs}`;
    }
    if (!/\bloading\s*=/i.test(nextAttrs)) {
      nextAttrs = ` loading="lazy"${nextAttrs}`;
    }
    return `<img${nextAttrs}>`;
  });

  return out;
}
