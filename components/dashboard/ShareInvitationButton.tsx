"use client";

import { useState } from "react";
import { Share2, Copy, Check, ExternalLink, X, Download, Loader2 } from "lucide-react";
import { downloadWeddingCardPdf } from "@/lib/downloadWeddingPdf";

interface ShareInvitationButtonProps {
  slug: string;
  title?: string;
  variant?: "icon" | "pill";
  isPdf?: boolean;
}

export default function ShareInvitationButton({
  slug,
  title,
  variant = "icon",
  isPdf = false,
}: ShareInvitationButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadWeddingCardPdf(
        `/api/public/wedding/${encodeURIComponent(slug)}/render`,
        `${slug}-invitation.pdf`
      );
    } catch {
      // ignore
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getFullUrl = () => {
    const path = `/w/${encodeURIComponent(slug)}`;
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return path;
  };

  const handleCopy = async () => {
    const url = getFullUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleWhatsApp = () => {
    const url = getFullUrl();
    const text = encodeURIComponent(
      `🙏 You are cordially invited to our wedding! View the invitation card here:\n${url}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handleNativeShare = async () => {
    const url = getFullUrl();
    const shareTitle = title ? `${title} — Wedding Invitation` : "Wedding Invitation";
    const shareText = "You are cordially invited to our wedding! View the invitation here:";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url });
        return;
      } catch {
        // fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <>
      {variant === "pill" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-stone-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 text-[#6B0D14]" />
          <span>Share</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Share Invitation"
          aria-label="Share Invitation"
          className="w-8 h-8 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-[#6B0D14] inline-flex items-center justify-center transition cursor-pointer shrink-0"
        >
          <Share2 className="w-3.5 h-3.5 text-[#6B0D14]" />
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Subtle Warm Header */}
            <div className="px-4 py-3 bg-[#FAF4EB]/90 border-b border-[#EADBCE]/80 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-full bg-[#6B0D14]/10 text-[#6B0D14] flex items-center justify-center shrink-0">
                  <Share2 className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#6B0D14] truncate">
                    Share Invitation
                  </h3>
                  {title && (
                    <p className="text-[11px] text-stone-600 truncate">{title}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg hover:bg-[#EADBCE]/50 text-stone-500 hover:text-[#6B0D14] cursor-pointer shrink-0 transition"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Clean List Options */}
            <div className="p-2 space-y-1">
              {isPdf && (
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-[#FAF4EB] text-[#6B0D14] text-xs font-semibold transition flex items-center gap-3 cursor-pointer disabled:opacity-60"
                >
                  <span className="w-8 h-8 rounded-full bg-[#6B0D14] text-[#FFF8EA] flex items-center justify-center shrink-0">
                    {downloadingPdf ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </span>
                  <span>{downloadingPdf ? "Generating PDF..." : "Download PDF File"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleWhatsApp}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-emerald-50/70 text-stone-800 text-xs font-medium transition flex items-center gap-3 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.31.38-.44.51-.14.14-.3.3-.13.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
                  </svg>
                </span>
                <span>Share on WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-stone-100 text-stone-800 text-xs font-medium transition flex items-center gap-3 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </span>
                <span className={copied ? "text-emerald-700 font-semibold" : ""}>
                  {copied ? "Link Copied!" : "Copy Invitation Link"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-stone-100 text-stone-800 text-xs font-medium transition flex items-center gap-3 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4" />
                </span>
                <span>More Share Options</span>
              </button>

              <a
                href={`/w/${encodeURIComponent(slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3 py-2.5 rounded-xl hover:bg-stone-100 text-stone-800 text-xs font-medium transition flex items-center gap-3"
              >
                <span className="w-8 h-8 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                  <ExternalLink className="w-4 h-4" />
                </span>
                <span>Open Live Card</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
