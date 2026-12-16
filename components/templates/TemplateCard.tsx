"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, Check } from "lucide-react";
import PdfPreviewModal from "./PdfPreviewModal";

let purchasedCache: { slugs: Set<string>; expiresAt: number } | null = null;
let purchasedInflight: Promise<Set<string>> | null = null;

export async function fetchPurchasedTemplateSlugs(): Promise<Set<string>> {
  const now = Date.now();
  if (purchasedCache && purchasedCache.expiresAt > now) {
    return purchasedCache.slugs;
  }
  if (purchasedInflight) {
    return purchasedInflight;
  }

  purchasedInflight = (async () => {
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
      if (!res.ok) return new Set<string>();
      const data = await res.json();
      if (!data.success || !Array.isArray(data.orders)) return new Set<string>();
      const slugs = new Set<string>(
        data.orders
          .map((o: { templateSlug?: string }) => String(o.templateSlug || "").trim())
          .filter(Boolean)
      );
      purchasedCache = { slugs, expiresAt: Date.now() + 30_000 };
      return slugs;
    } catch {
      return new Set<string>();
    } finally {
      purchasedInflight = null;
    }
  })();

  return purchasedInflight;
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
  const previewHref = previewUrl || `/preview/${encodeURIComponent(slug)}`;
  const normalizedFormat = format.toLowerCase();
  const formatSubtitle =
    normalizedFormat === "website"
      ? "English"
      : normalizedFormat === "video"
        ? "Video"
        : "PDF";

  const resolvedThumb = thumbnail || "/images/ganesh-cover.webp";
  const isUnoptimizedThumb =
    resolvedThumb.startsWith("data:") || /^https?:\/\//i.test(resolvedThumb);

  const thumbnailImage = (
    <>
      <Image
        src={resolvedThumb}
        alt={title}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        unoptimized={isUnoptimizedThumb}
        className="object-cover group-hover:scale-105 transition-transform duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />
    </>
  );

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 flex flex-col group relative border border-stone-100">
      {/* ── CARD THUMBNAIL ── */}
      <div className="relative overflow-hidden bg-[#FAF6EE] aspect-[9/16] md:aspect-auto md:h-[430px]">
        {normalizedFormat === "pdf" ? (
          <button
            type="button"
            onClick={() => setPdfModalOpen(true)}
            className="block w-full h-full cursor-pointer text-left"
          >
            {thumbnailImage}
          </button>
        ) : (
          <Link href={previewHref} target="_blank" className="block w-full h-full">
            {thumbnailImage}
          </Link>
        )}

        {/* Top-right: Format badge */}
        <div className="absolute top-2.5 right-2.5 z-10 pointer-events-none">
          <span className="px-2.5 py-1 rounded-full bg-white text-[10px] font-black text-stone-800 shadow-sm tracking-wide uppercase">
            {format}
          </span>
        </div>

        {/* Desktop hover overlay: View Preview CTA */}
        <div className="hidden sm:flex absolute inset-0 z-10 items-center justify-center bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] text-[#42050D] text-xs font-bold tracking-wide shadow-[0_6px_20px_rgba(0,0,0,0.35)] border border-amber-200/90 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
            <Eye className="w-3.5 h-3.5 text-[#42050D]" />
            Live Preview
          </span>
        </div>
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
          className={`w-full px-2 sm:px-4 py-2 sm:py-2.5 rounded-full font-bold text-[10px] sm:text-sm whitespace-nowrap shadow-sm hover:shadow-md transition cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 ${
            isPurchased
              ? "bg-emerald-700 hover:bg-emerald-800 text-white"
              : "bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white"
          }`}
        >
          {isPurchased ? (
            <>
              <Check className="hidden sm:inline-block w-3.5 h-3.5 shrink-0" />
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

