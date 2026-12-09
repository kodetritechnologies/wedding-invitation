import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { TemplateManager } from "@/lib/template-engine";

function injectPreviewProtection(html: string, page?: number | null): string {
  const watermarkSvg = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='460' height='340' viewBox='0 0 460 340'>
      <g transform='rotate(-24 230 170)'>
        <text x='230' y='170' text-anchor='middle' fill='rgba(107,13,20,0.075)' font-family='sans-serif' font-size='14' font-weight='700' letter-spacing='3'>MANGAL PATRIKA PREVIEW</text>
      </g>
    </svg>`
  );
  const protectionSnippet = `
<style id="mangal-preview-protection-css">
  #mangal-preview-watermark {
    position: fixed;
    inset: 0;
    z-index: 999999;
    pointer-events: none;
    user-select: none;
    -webkit-user-select: none;
    background-image: url("data:image/svg+xml,${watermarkSvg}");
    background-repeat: repeat;
  }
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
</style>
<div id="mangal-preview-watermark" aria-hidden="true"></div>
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
    await dbConnect();
    const { slug } = await params;
    const pageParam = req.nextUrl.searchParams.get("page");
    const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : NaN;
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : null;

    const template = await InvitationTemplate.findOne({ slug });
    if (!template) {
      return new NextResponse("Template not found", { status: 404 });
    }

    const rawHtml = await TemplateManager.generatePreviewHtml(template);
    const html = injectPreviewProtection(rawHtml, page);

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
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

    const template = await InvitationTemplate.findOne({ slug });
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
        "Cache-Control": "no-store, no-cache, must-revalidate",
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
