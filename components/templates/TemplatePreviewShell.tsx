"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Monitor, Smartphone, Sparkles } from "lucide-react";

interface TemplatePreviewShellProps {
  slug: string;
  title: string;
}

export default function TemplatePreviewShell({ slug, title }: TemplatePreviewShellProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const encodedSlug = encodeURIComponent(slug);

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

  return (
    <div className="h-[100dvh] flex flex-col bg-stone-950 font-['Poppins',sans-serif] overflow-hidden">
      {/* Compact Royal Top Bar */}
      <header className="h-14 shrink-0 bg-[#50080E] border-b border-[#D6A64B]/30 px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 text-[#FDFBF7]">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/templates"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </Link>
          <span className="text-xs sm:text-sm font-medium tracking-wide truncate text-[#FDF2D0]">
            {title}
          </span>
        </div>

        {/* Viewport Switcher */}
        <div className="hidden md:flex items-center gap-1 bg-black/30 p-1 rounded-full border border-[#D6A64B]/25">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
              viewport === "desktop"
                ? "bg-[#D6A64B] text-[#42050D]"
                : "text-[#FDFBF7]/80 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
              viewport === "mobile"
                ? "bg-[#D6A64B] text-[#42050D]"
                : "text-[#FDFBF7]/80 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Mobile
          </button>
        </div>

        <Link
          href={`/customize/${encodedSlug}`}
          className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:brightness-105 text-[#42050D] text-xs sm:text-sm font-bold shadow-md transition shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="sm:hidden">Edit</span>
          <span className="hidden sm:inline">Edit This Template</span>
        </Link>
      </header>

      {/* Live Preview Iframe */}
      <div
        className={`flex-1 min-h-0 flex items-center justify-center bg-stone-900 overflow-hidden ${
          viewport === "mobile" ? "p-0 md:p-4" : "p-0"
        }`}
      >
        <div
          className={`transition-all duration-300 bg-white shadow-2xl overflow-hidden ${
            viewport === "mobile"
              ? "w-full h-full md:w-[390px] md:max-h-[844px] md:rounded-3xl md:border-4 md:border-stone-800"
              : "w-full h-full"
          }`}
        >
          <iframe
            src={`/api/public/templates/${encodedSlug}/preview`}
            title={`${title} Live Preview`}
            onLoad={handleIframeLoad}
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
}
