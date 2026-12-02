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
          overflow-x: hidden !important;
          max-width: 100% !important;
        }
        html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
      `;
      doc.head?.appendChild(style);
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
    <div className="h-[100dvh] w-full bg-white overflow-hidden">
      <iframe
        src={draftHtml === null ? `/api/public/templates/${encodedSlug}/preview` : undefined}
        srcDoc={draftHtml !== null ? draftHtml : undefined}
        title={`${title} Live Preview`}
        onLoad={handleIframeLoad}
        className="w-full h-full border-0"
      />
    </div>
  );
}
