"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X, Share2, CheckCircle2, Check } from "lucide-react";
import WishlistButton from "./WishlistButton";

export interface PdfPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  slug: string;
  price: number | string;
  thumbnail: string;
  screens?: string[];
  editHref: string;
  isPurchased?: boolean;
  likesCount?: number;
}

export default function PdfPreviewModal({
  open,
  onClose,
  title,
  slug,
  price,
  thumbnail,
  screens,
  editHref,
  isPurchased = false,
  likesCount = 0,
}: PdfPreviewModalProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const validScreens = (screens || []).filter(Boolean);
  const hasCustomScreens = validScreens.length > 0;
  const pageCount = hasCustomScreens ? validScreens.length : 3;
  const basePreviewUrl = `/api/public/templates/${encodeURIComponent(slug)}/preview`;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || pageCount === 0) return;
    const itemWidth = el.scrollWidth / pageCount;
    if (itemWidth > 0) {
      setActiveSlide(Math.round(el.scrollLeft / itemWidth));
    }
  };

  const scrollToSlide = (idx: number) => {
    const el = scrollRef.current;
    if (!el || pageCount === 0) return;
    const itemWidth = el.scrollWidth / pageCount;
    el.scrollTo({ left: idx * itemWidth, behavior: "smooth" });
    setActiveSlide(idx);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${editHref}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title,
          text: `Check out ${title} wedding invitation`,
          url,
        });
        return;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        // Fallback to clipboard copy below
      }
    }

    let didCopy = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(url);
        didCopy = true;
      }
    } catch {
      didCopy = false;
    }

    if (!didCopy) {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        didCopy = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        didCopy = false;
      }
    }

    if (didCopy) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6"
      style={{ zIndex: 99999 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Preview`}
    >
      <div
        className="relative w-full max-w-[1120px] bg-white rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] md:min-h-[600px] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-right action bar: Wishlist, Share, Close */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <WishlistButton
            slug={slug}
            initialCount={likesCount}
            size="sm"
            showCount={true}
            className="h-9 px-3 bg-white border border-stone-200 hover:bg-rose-50/70 shadow-2xs"
          />

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share this product"
            title={copied ? "Link copied!" : "Share template link"}
            className={`relative h-9 rounded-full bg-white border flex items-center justify-center gap-1.5 transition cursor-pointer ${
              copied
                ? "px-3 border-emerald-300 text-emerald-700 bg-emerald-50"
                : "w-9 border-stone-200 text-stone-600 hover:bg-stone-50"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold">Copied!</span>
              </>
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-9 h-9 rounded-full bg-white border border-stone-300 text-stone-700 hover:bg-stone-100 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Left / Top: Media Pane */}
        <div className="w-full md:w-[60%] bg-white p-5 pt-14 sm:p-8 sm:pt-14 md:p-10 flex flex-col justify-center">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className={`w-full flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 md:pb-0 scrollbar-none ${
              pageCount === 1 ? "justify-center" : ""
            }`}
          >
            {hasCustomScreens
              ? validScreens.map((src, idx) => (
                  <div
                    key={idx}
                    className={`shrink-0 snap-center rounded-lg overflow-hidden shadow-sm border border-stone-200/70 bg-stone-50 ${
                      pageCount === 1
                        ? "w-[72%] sm:w-[48%] md:w-[52%]"
                        : "w-[72%] sm:w-[46%] md:w-[calc((100%-2rem)/3)]"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${title} – Page ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-[9/16] object-cover"
                    />
                  </div>
                ))
              : [1, 2, 3].map((pageNum) => (
                  <div
                    key={pageNum}
                    className="shrink-0 w-[72%] sm:w-[46%] md:w-[calc((100%-2rem)/3)] snap-center rounded-lg overflow-hidden shadow-sm border border-stone-200/70 bg-stone-950"
                  >
                    <iframe
                      src={`${basePreviewUrl}?page=${pageNum}`}
                      title={`${title} – Page ${pageNum}`}
                      scrolling="no"
                      className="w-full aspect-[9/16] border-0 pointer-events-none block"
                    />
                  </div>
                ))}
          </div>

          {/* Mobile scroll dots */}
          {pageCount > 1 && (
            <div className="flex md:hidden items-center justify-center gap-1.5 mt-3">
              {Array.from({ length: pageCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeSlide === idx
                      ? "w-5 bg-[#720E16]"
                      : "w-2 bg-stone-300"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right / Bottom: Content Pane */}
        <div className="w-full md:w-[40%] px-6 pb-6 pt-2 sm:px-8 sm:pb-8 md:p-10 md:pl-4 flex flex-col justify-center gap-4 bg-white overflow-y-auto">
          <h3 className="text-xl sm:text-2xl font-bold text-stone-900 leading-snug">
            {title}
          </h3>

          <ul className="space-y-2.5 text-sm text-stone-700">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#4e9459] shrink-0" />
              <span>Instant Edit &amp; Download</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#4e9459] shrink-0" />
              <span>Free Edits Available</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#4e9459] shrink-0" />
              <span>Share Anywhere – Social Media Ready</span>
            </li>
          </ul>

          <div className="text-2xl sm:text-3xl font-extrabold text-[#720E16] pt-1">
            {price === 0 ? "FREE" : `₹${price}`}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href={editHref}
              onClick={onClose}
              className="flex-1 py-2.5 px-5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white font-bold text-sm text-center shadow-sm hover:shadow-md transition whitespace-nowrap"
            >
              {isPurchased ? "Customize & Publish" : "Edit This Template"}
            </Link>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
