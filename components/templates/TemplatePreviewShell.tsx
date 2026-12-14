"use client";

import { useEffect, useRef, useState } from "react";
import { loadDraftFromStorage } from "@/lib/draftStorage";

interface TemplatePreviewShellProps {
  slug: string;
  title: string;
}

export default function TemplatePreviewShell({ slug, title }: TemplatePreviewShellProps) {
  const encodedSlug = encodeURIComponent(slug);
  const [draftHtml, setDraftHtml] = useState<string | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const draftCustomerDataRef = useRef<Record<string, unknown> | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("draft") !== "1") return;

    let cancelled = false;
    setLoadingDraft(true);

    (async () => {
      try {
        const parsed = await loadDraftFromStorage(slug);
        console.info("[MangalPreview] loaded draft:", {
          slug,
          found: Boolean(parsed),
          groomName: parsed?.basicInfo?.groomName || "",
          hasGroomPhoto: Boolean(parsed?.couplePhotos?.groomPhoto),
          hasBridePhoto: Boolean(parsed?.couplePhotos?.bridePhoto),
          galleryCount: Array.isArray(parsed?.galleryPhotos) ? parsed.galleryPhotos.length : 0,
          rsvpMessage: parsed?.rsvpInfo?.message || "",
        });
        if (!parsed || cancelled) return;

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
        const rawEvents = Array.isArray(parsed.eventsList) ? parsed.eventsList : [];
        const events = await Promise.all(
          rawEvents.map(async (ev: Record<string, any>) => {
            if (!ev || typeof ev !== "object") return ev;
            if (typeof ev.lat === "number" && typeof ev.lng === "number") return ev;
            const link = typeof ev.mapLink === "string" ? ev.mapLink.trim() : "";
            const venue = typeof ev.venue === "string" ? ev.venue.trim() : "";

            // Try extracting coords directly from URL first
            if (link) {
              const decodedLink = link.replace(/%2C/gi, ",");
              const directMatch =
                decodedLink.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
                decodedLink.match(/[?&](?:q|ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/) ||
                decodedLink.match(/\/maps\/(?:search|place)\/(-?\d+\.\d+),(-?\d+\.\d+)/) ||
                decodedLink.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
              if (directMatch) {
                return {
                  ...ev,
                  lat: Number.parseFloat(directMatch[1]),
                  lng: Number.parseFloat(directMatch[2]),
                };
              }
              try {
                const r = await fetch(`/api/public/resolve-map?url=${encodeURIComponent(link)}`);
                if (r.ok) {
                  const data = await r.json();
                  if (data?.success && typeof data.lat === "number" && typeof data.lng === "number") {
                    return { ...ev, lat: data.lat, lng: data.lng, mapLink: data.resolvedUrl || link };
                  }
                }
              } catch {
                // fallback to venue geocode
              }
            }

            if (venue) {
              try {
                const r = await fetch(
                  `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(venue)}`
                );
                if (r.ok) {
                  const results = await r.json();
                  if (Array.isArray(results) && results[0]?.lat && results[0]?.lon) {
                    return {
                      ...ev,
                      lat: Number.parseFloat(results[0].lat),
                      lng: Number.parseFloat(results[0].lon),
                    };
                  }
                }
              } catch {
                // ignore geocode failure
              }
            }
            return ev;
          })
        );
        console.info(
          "[MangalPreview] resolved events:",
          events.map((e: Record<string, any>) => ({
            name: e?.name,
            venue: e?.venue,
            lat: e?.lat,
            lng: e?.lng,
          }))
        );
        const saveTheDateEvent =
          events.find((e: { isSaveTheDate?: boolean; date?: string }) => e?.isSaveTheDate && e?.date) ||
          events.find((e: { date?: string }) => e?.date);

        const customerDataPayload: Record<string, unknown> = {
          isPersonalized: true,
          ...(parsed.basicInfo || {}),
          ...(parsed.parentsInfo || {}),
          couplePhotos: parsed.couplePhotos || {},
          galleryPhotos: parsed.galleryPhotos || [],
          events,
          ...(saveTheDateEvent?.date ? { weddingDate: saveTheDateEvent.date } : {}),
          ...(saveTheDateEvent?.venue
            ? { weddingVenue: saveTheDateEvent.venue, venue: saveTheDateEvent.venue }
            : {}),
          backgroundMusic: parsed.backgroundMusic || {},
          rsvp: parsed.rsvpInfo || {},
          groom_name: parsed.basicInfo?.groomName || "",
          bride_name: parsed.basicInfo?.brideName || "",
          groomParents: parsed.parentsInfo?.groomParentsName || "",
          brideParents: parsed.parentsInfo?.brideParentsName || "",
          hashtag: parsed.basicInfo?.weddingHashtag || "",
          ...nonEmptyDynamic,
        };
        draftCustomerDataRef.current = customerDataPayload;

        let res = await fetch(`/api/public/templates/${encodedSlug}/preview`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerData: customerDataPayload }),
        });

        // If large base64 images caused the POST to fail, retry without image strings
        // and let handleIframeLoad inject the full images directly into the iframe DOM.
        if (!res.ok) {
          console.warn("Draft preview POST failed with status:", res.status, "— retrying without large images");
          const lightPayload = {
            ...customerDataPayload,
            couplePhotos: { groomPhoto: "", bridePhoto: "" },
            galleryPhotos: [],
          };
          res = await fetch(`/api/public/templates/${encodedSlug}/preview`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customerData: lightPayload }),
          });
        }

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
      const win = e.currentTarget.contentWindow as
        | (Window & {
            __MANGAL_CUSTOMER_DATA__?: Record<string, unknown>;
            __MANGAL_INIT_ENHANCEMENTS__?: () => void;
          })
        | null;
      if (win && draftCustomerDataRef.current) {
        const d = draftCustomerDataRef.current as Record<string, any>;
        win.__MANGAL_CUSTOMER_DATA__ = {
          ...(win.__MANGAL_CUSTOMER_DATA__ || {}),
          isPersonalized: true,
          couplePhotos: d.couplePhotos || { groomPhoto: "", bridePhoto: "" },
          galleryPhotos: Array.isArray(d.galleryPhotos) ? d.galleryPhotos : [],
          events: Array.isArray(d.events) ? d.events : [],
          side: d.side === "bride" ? "bride" : "groom",
          groomName: d.groomName || "",
          groomShortName: d.groomShortName || "",
          brideName: d.brideName || "",
          brideShortName: d.brideShortName || "",
          invitationMessage: d.invitationMessage || "",
          thankYouMessage: d.thankYouMessage || "",
          groomParents: d.groomParents || "",
          groomParentsPrefix: d.groomParentsPrefix || "",
          groomGrandparentsPrefix: d.groomGrandparentsPrefix || "",
          groomGrandparentsName:
            d.groomGrandparentsName || d.groomGrandparents || d.groomGrandParents || "",
          brideParents: d.brideParents || "",
          brideParentsPrefix: d.brideParentsPrefix || "",
          brideGrandparentsPrefix: d.brideGrandparentsPrefix || "",
          brideGrandparentsName:
            d.brideGrandparentsName || d.brideGrandparents || d.brideGrandParents || "",
          weddingHashtag: d.weddingHashtag || d.hashtag || "",
          weddingDate: d.weddingDate || "",
          venue: d.venue || "",
          rsvpEnabled: d.rsvp?.enabled !== false,
          rsvpMessage: d.rsvp?.message || "",
        };
        if (typeof win.__MANGAL_INIT_ENHANCEMENTS__ === "function") {
          win.__MANGAL_INIT_ENHANCEMENTS__();
        }
      }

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
