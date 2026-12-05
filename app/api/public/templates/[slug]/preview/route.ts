import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import InvitationTemplate from "@/models/InvitationTemplate";
import { TemplateManager } from "@/lib/template-engine";

function injectPreviewProtection(html: string): string {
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

  if (html.includes("</body>")) {
    return html.replace("</body>", `${protectionSnippet}\n</body>`);
  }
  return `${html}${protectionSnippet}`;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await dbConnect();
    const { slug } = await params;

    const template = await InvitationTemplate.findOne({ slug });
    if (!template) {
      return new NextResponse("Template not found", { status: 404 });
    }

    const rawHtml = await TemplateManager.generatePreviewHtml(template);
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
