"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Check } from "lucide-react";
import PdfPreviewModal from "./PdfPreviewModal";

export async function fetchPurchasedTemplateSlugs(): Promise<Set<string>> {
  try {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
        : null;
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch("/api/orders/my-orders", {
      headers,
      credentials: "include",
    });
    if (!res.ok) return new Set();
    const data = await res.json();
    if (!data.success || !Array.isArray(data.orders)) return new Set();
    return new Set(
      data.orders
        .map((o: { templateSlug?: string }) => String(o.templateSlug || "").trim())
        .filter(Boolean)
    );
  } catch {
    return new Set();
  }
}

export interface TemplateCardProps {
  slug: string;
  title: string;
  thumbnail?: string;
  screens?: string[];
  format: string;
  category?: string;
  price: number | string;
  previewUrl?: string;
  customizeUrl?: string;
  isPurchased?: boolean;
  likesCount?: number;
}

export default function TemplateCard({
  slug,
  title,
  thumbnail,
  screens,
  format,
  category = "wedding",
  price,
  previewUrl,
  customizeUrl,
  isPurchased = false,
  likesCount = 0,
}: TemplateCardProps) {
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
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
      {/* ── CARD THUMBNAIL ── */}
      <div className="relative overflow-hidden bg-[#FAF6EE] aspect-[9/16] md:aspect-auto md:h-[430px]">
        <Link href={editHref} className="block w-full h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail || "/images/ganesh-cover.webp"}
            alt={title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
        </Link>

        {/* Top-right: Format badge */}
        <div className="absolute top-2.5 right-2.5 z-10">
          <span className="px-2.5 py-1 rounded-full bg-white text-[10px] font-black text-stone-800 shadow-sm tracking-wide uppercase">
            {format}
          </span>
        </div>

        {/* Mobile: always-visible compact Live Preview pill */}
        {normalizedFormat === "pdf" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPdfModalOpen(true);
            }}
            className="sm:hidden absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-xs text-[#EDD08D] text-[10px] font-bold shadow-md border border-amber-200/40 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3 h-3" />
            <span>Live Preview</span>
          </button>
        ) : (
          previewUrl && (
            <Link
              href={previewUrl}
              target="_blank"
              onClick={(e) => e.stopPropagation()}
              className="sm:hidden absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-xs text-[#EDD08D] text-[10px] font-bold shadow-md border border-amber-200/40 whitespace-nowrap"
            >
              <Eye className="w-3 h-3" />
              <span>Live Preview</span>
            </Link>
          )
        )}

        {/* Desktop hover overlay: View Preview CTA */}
        {normalizedFormat === "pdf" ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPdfModalOpen(true);
            }}
            className="hidden sm:flex absolute inset-0 z-10 items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] text-[#42050D] text-xs font-bold tracking-wide shadow-[0_6px_20px_rgba(0,0,0,0.35)] border border-amber-200/90 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
              <Eye className="w-3.5 h-3.5 text-[#42050D]" />
              Live Preview
            </span>
          </button>
        ) : (
          previewUrl && (
            <Link
              href={previewUrl}
              target="_blank"
              onClick={(e) => e.stopPropagation()}
              className="hidden sm:flex absolute inset-0 z-10 items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            >
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] text-[#42050D] text-xs font-bold tracking-wide shadow-[0_6px_20px_rgba(0,0,0,0.35)] border border-amber-200/90 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                <Eye className="w-3.5 h-3.5 text-[#42050D]" />
                Live Preview
              </span>
            </Link>
          )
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
          className={`w-full py-2 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center gap-1.5 ${
            isPurchased
              ? "bg-emerald-700 hover:bg-emerald-800 text-white"
              : "bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white"
          }`}
        >
          {isPurchased ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Customize &amp; Publish</span>
            </>
          ) : (
            <span>Edit This Template</span>
          )}
        </Link>
      </div>
      {normalizedFormat === "pdf" && pdfModalOpen && (
        <PdfPreviewModal
          open={pdfModalOpen}
          onClose={() => setPdfModalOpen(false)}
          title={title}
          slug={slug}
          price={price}
          thumbnail={thumbnail || "/images/ganesh-cover.webp"}
          screens={screens}
          editHref={editHref}
          isPurchased={isPurchased}
          likesCount={likesCount}
        />
      )}
    </div>
  );
}

