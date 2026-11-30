"use client";

import Link from "next/link";
import { Eye, Play } from "lucide-react";

export interface TemplateCardProps {
  slug: string;
  title: string;
  thumbnail?: string;
  format: string;
  category?: string;
  price: number | string;
  previewUrl?: string;
  customizeUrl?: string;
}

export default function TemplateCard({
  slug,
  title,
  thumbnail,
  format,
  category = "wedding",
  price,
  previewUrl,
  customizeUrl,
}: TemplateCardProps) {
  const editHref = customizeUrl || `/customize/${encodeURIComponent(slug)}`;
  const normalizedFormat = format.toLowerCase();
  const formatSubtitle =
    normalizedFormat === "website"
      ? "English"
      : normalizedFormat === "video"
        ? "Video"
        : "PDF";

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 flex flex-col group relative border border-stone-100">
      {/* ── CARD THUMBNAIL (Full bleed cover image) ── */}
      <div className="relative overflow-hidden">
        <Link href={editHref} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail || "/images/ganesh-cover.jpg"}
            alt={title}
            className="w-full aspect-[3/4] object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
        </Link>

        {/* Top-right: Format badge */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <span className="px-2.5 py-1 rounded-full bg-white text-[10px] font-black text-stone-800 shadow-sm tracking-wide uppercase">
            {format}
          </span>
        </div>

        {/* Center: Play icon */}
        <Link
          href={editHref}
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
        >
          <div className="w-12 h-12 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center border border-white/30">
            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
          </div>
        </Link>

        {/* Bottom-right: Preview pill */}
        {previewUrl && (
          <div className="absolute bottom-3 right-3 z-10">
            <Link
              href={previewUrl}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 backdrop-blur-sm text-white text-[11px] font-bold hover:bg-black/90 transition shadow-md"
              onClick={(e) => e.stopPropagation()}
            >
              <Eye className="w-3 h-3" />
              Preview
            </Link>
          </div>
        )}
      </div>

      {/* ── CARD BODY ── */}
      <div className="p-3 sm:p-4 flex flex-col gap-1.5 sm:gap-2.5">
        <Link
          href={editHref}
          className="font-bold text-[13px] sm:text-[15px] text-stone-900 hover:text-[#720E16] transition leading-snug line-clamp-1"
        >
          {title}
        </Link>

        <p className="text-[11px] text-stone-400 capitalize">
          {category} &bull; {formatSubtitle}
        </p>

        <p className="text-sm sm:text-base font-black text-[#720E16]">₹{price}</p>

        <Link
          href={editHref}
          className="w-full py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center"
        >
          Edit This Template
        </Link>
      </div>
    </div>
  );
}

