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
      const cleanRel = relPath.startsWith("./") ? relPath.substring(2) : relPath;
      return `${attr}=${quote}${cleanPrefix}/${cleanRel}${quote}`;
    }
  );

  // 2. Handle url('...') in inline styles
  return rewritten.replace(
    /url\(\s*(["']?)(?!https?:\/\/|\/\/|\/|#|data:)(.*?)\1\s*\)/gi,
    (_match, quote, relPath) => {
      const cleanRel = relPath.startsWith("./") ? relPath.substring(2) : relPath;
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

  // 3. Resolve dynamic placeholders with customer-specific data
  processedHtml = resolvePlaceholders(processedHtml, customerData);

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
    slug: customerData.slug || "",
    guest: customerData.guest || null,
    rsvpEnabled: customerData.rsvp?.enabled !== false,
    events: Array.isArray(customerData.events) ? customerData.events : [],
    couplePhotos: customerData.couplePhotos || { groomPhoto: "", bridePhoto: "" },
    galleryPhotos: Array.isArray(customerData.galleryPhotos) ? customerData.galleryPhotos : [],
    groomName: customerData.groomName || "",
    brideName: customerData.brideName || "",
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
    } else if (musicMode === "custom" && backgroundMusicUrl) {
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
<audio id="mangal-bg-music" loop preload="auto"></audio>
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

  return processedHtml;
}
