import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { TemplateManager } from "@/lib/template-engine";
import { CACHE_KEYS, getOrSetCache } from "@/lib/redis";

function injectPreviewProtection(
  html: string,
  page?: number | null,
  showWatermark = true
): string {
  const watermarkSvg = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='220' viewBox='0 0 320 220'>
      <g transform='rotate(-24 160 110)'>
        <text x='160' y='110' text-anchor='middle' fill='rgba(107,13,20,0.22)' stroke='rgba(255,248,234,0.28)' stroke-width='0.6' paint-order='stroke' font-family='sans-serif' font-size='16' font-weight='700' letter-spacing='2.5'>MANGAL PATRIKA PREVIEW</text>
      </g>
    </svg>`
  );
  const watermarkCss = showWatermark
    ? `
  #mangal-preview-watermark {
    position: fixed;
    inset: 0;
    z-index: 999999;
    pointer-events: none;
    user-select: none;
    -webkit-user-select: none;
    background-image: url("data:image/svg+xml,${watermarkSvg}");
    background-repeat: repeat;
  }`
    : "";
  const watermarkDiv = showWatermark
    ? `\n<div id="mangal-preview-watermark" aria-hidden="true"></div>`
    : "";
  const protectionSnippet = `
<style id="mangal-preview-protection-css">${watermarkCss}
  #mangal-print-block-msg {
    display: none;
  }
  @media print {
    body > *:not(#mangal-print-block-msg) { display: none !important; }
    #mangal-print-block-msg {
      display: flex !important;
      position: fixed;
      inset: 0;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 32px;
      font-family: sans-serif;
      font-size: 18px;
      font-weight: 700;
      color: #6B0D14;
      background: #ffffff;
    }
  }
</style>${watermarkDiv}
<div id="mangal-print-block-msg">Preview Mode — Please purchase this template to print or download PDF.</div>
<script>
  document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  document.addEventListener('keydown', function(e){
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'p' || e.key.toLowerCase() === 's')) {
      e.preventDefault();
    }
  });
</script>`;

  const pageIsolationSnippet =
    page && page > 0
      ? `
<style id="mangal-preview-page-css">
  html, body {
    overflow: hidden !important;
    height: 100vh !important;
    min-height: 100vh !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .card {
    display: none !important;
    height: 100vh !important;
    width: 100vw !important;
    max-width: 100vw !important;
  }
  .card:nth-of-type(${page}) {
    display: block !important;
  }
</style>
<script>
  (function() {
    var targetIdx = ${page - 1};
    function isolatePage() {
      var cards = document.querySelectorAll('.card');
      var list = cards.length ? cards : document.querySelectorAll('main, section');
      if (!list.length) return;
      var safeIdx = Math.min(Math.max(targetIdx, 0), list.length - 1);
      for (var i = 0; i < list.length; i++) {
        list[i].style.setProperty('display', i === safeIdx ? 'block' : 'none', 'important');
      }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', isolatePage);
    } else {
      isolatePage();
    }
  })();
</script>`
      : "";

  const fullSnippet = `${protectionSnippet}${pageIsolationSnippet}`;

  if (html.includes("</body>")) {
    return html.replace("</body>", `${fullSnippet}\n</body>`);
  }
  return `${html}${fullSnippet}`;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const pageParam = req.nextUrl.searchParams.get("page");
    const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : NaN;
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : null;

    const html = await getOrSetCache<string | null>(
      CACHE_KEYS.templatePreview(slug, page),
      300,
      async () => {
        await dbConnect();
        const template = await InvitationTemplate.findOne({ slug })
          .select("slug format packagePath manifest designSettings")
          .lean<any>();
        if (!template) return null;

        const rawHtml = await TemplateManager.generatePreviewHtml(template);
        const isPdf = String(template.format || "").toLowerCase() === "pdf";
        return injectPreviewProtection(rawHtml, page, isPdf);
      }
    );

    if (!html) {
      return new NextResponse("Template not found", { status: 404 });
    }

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
      },
    });
  } catch (err: any) {
    return new NextResponse(`Error rendering preview: ${err.message}`, {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await dbConnect();
    const { slug } = await params;

    const template = await InvitationTemplate.findOne({ slug })
      .select("slug format packagePath manifest designSettings")
      .lean<any>();
    if (!template) {
      return new NextResponse("Template not found", { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    const sampleOverrides = body.customerData || body || {};
    const designOverrides = body.designSettings || {};

    const templateWithOverrides = {
      slug: template.slug,
      format: template.format,
      packagePath: template.packagePath,
      manifest: template.manifest,
      designSettings: {
        ...(template.designSettings || {}),
        ...designOverrides,
      },
    };

    const rawHtml = await TemplateManager.generatePreviewHtml(templateWithOverrides, sampleOverrides);
    const html = injectPreviewProtection(rawHtml);

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
      },
    });
  } catch (err: any) {
    return new NextResponse(`Error rendering preview: ${err.message}`, {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
