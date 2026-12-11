"use client";

import { useEffect, useState } from "react";

interface TemplatePreviewShellProps {
  slug: string;
  title: string;
}

export default function TemplatePreviewShell({ slug, title }: TemplatePreviewShellProps) {
  const encodedSlug = encodeURIComponent(slug);
  const [draftHtml, setDraftHtml] = useState<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("draft") !== "1") return;

    const raw = localStorage.getItem(`mangal_draft_${slug}`);
    if (!raw) return;

    let cancelled = false;
    setLoadingDraft(true);

    (async () => {
      try {
        const parsed = JSON.parse(raw);
        const dynamicData =
          parsed.dynamicFieldsData && typeof parsed.dynamicFieldsData === "object"
            ? parsed.dynamicFieldsData
            : {};
        const nonEmptyDynamic: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(dynamicData)) {
          if (v !== "" && v !== null && v !== undefined) {
            nonEmptyDynamic[k] = v;
          }
        }
        const payload = {
          customerData: {
            ...(parsed.basicInfo || {}),
            ...(parsed.parentsInfo || {}),
            couplePhotos: parsed.couplePhotos || {},
            galleryPhotos: parsed.galleryPhotos || [],
            events: parsed.eventsList || [],
            backgroundMusic: parsed.backgroundMusic || {},
            rsvp: parsed.rsvpInfo || {},
            groom_name: parsed.basicInfo?.groomName || "",
            bride_name: parsed.basicInfo?.brideName || "",
            groomParents: parsed.parentsInfo?.groomParentsName || "",
            brideParents: parsed.parentsInfo?.brideParentsName || "",
            hashtag: parsed.basicInfo?.weddingHashtag || "",
            ...nonEmptyDynamic,
          },
        };
        const res = await fetch(`/api/public/templates/${encodedSlug}/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok && !cancelled) {
          const html = await res.text();
          setDraftHtml(html);
        }
      } catch {
        // Fallback to default preview URL
      } finally {
        if (!cancelled) setLoadingDraft(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, encodedSlug]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "p" || e.key.toLowerCase() === "s")) {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleIframeLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    try {
      const doc = e.currentTarget.contentDocument;
      if (!doc || doc.getElementById("preview-scrollbar-style")) return;
      const style = doc.createElement("style");
      style.id = "preview-scrollbar-style";
      style.textContent = `
        html, body {
          scrollbar-width: none !important;
          -ms-overflow-style: none !important;
          overflow-x: clip !important;
          max-width: 100% !important;
        }
        html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
      `;
      doc.head?.appendChild(style);

      if (!doc.getElementById("mangal-preview-print-guard")) {
        const guardStyle = doc.createElement("style");
        guardStyle.id = "mangal-preview-print-guard";
        guardStyle.textContent = `
          @media print {
            body > *:not(#mangal-print-block-msg) { display: none !important; }
            #mangal-print-block-msg { display: flex !important; }
          }
        `;
        doc.head?.appendChild(guardStyle);
      }
      if (doc.body && !doc.getElementById("mangal-print-block-msg")) {
        const msg = doc.createElement("div");
        msg.id = "mangal-print-block-msg";
        msg.style.cssText =
          "display:none;position:fixed;inset:0;align-items:center;justify-content:center;text-align:center;padding:32px;font-family:sans-serif;font-size:18px;font-weight:700;color:#6B0D14;background:#fff;";
        msg.textContent = "Preview Mode — Please purchase this template to print or download PDF.";
        doc.body.appendChild(msg);
      }
      doc.addEventListener("contextmenu", (ev) => ev.preventDefault());
      doc.addEventListener("keydown", (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && (ev.key.toLowerCase() === "p" || ev.key.toLowerCase() === "s")) {
          ev.preventDefault();
        }
      });
    } catch {
      // Ignore if cross-origin
    }
  };

  if (loadingDraft) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-white text-stone-600 text-sm">
        Loading preview...
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full bg-white overflow-hidden">
      <iframe
        src={draftHtml === null ? `/api/public/templates/${encodedSlug}/preview` : undefined}
        srcDoc={draftHtml !== null ? draftHtml : undefined}
        title={`${title} Live Preview`}
        onLoad={handleIframeLoad}
        className="w-full h-full border-0 print:hidden"
      />
    </div>
  );
}
