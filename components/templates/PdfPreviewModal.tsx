"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Share2, CheckCircle2, Check } from "lucide-react";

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

  if (!open) return null;

  const fallbackImg = thumbnail || "/images/ganesh-cover.jpg";
  const displayScreens =
    screens && screens.length > 0
      ? screens
      : [fallbackImg, fallbackImg, fallbackImg];

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const itemWidth = el.scrollWidth / displayScreens.length;
    if (itemWidth > 0) {
      setActiveSlide(Math.round(el.scrollLeft / itemWidth));
    }
  };

  const scrollToSlide = (idx: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const itemWidth = el.scrollWidth / displayScreens.length;
    el.scrollTo({ left: idx * itemWidth, behavior: "smooth" });
    setActiveSlide(idx);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/templates/${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Preview`}
    >
      <div
        className="relative w-full max-w-[1120px] bg-white rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] md:min-h-[600px] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top-right action bar: Share, Close */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2.5">

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share this product"
            className="relative w-9 h-9 rounded-full bg-white border border-stone-200 text-stone-600 hover:bg-stone-50 flex items-center justify-center transition cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600" />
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
            className="w-full flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 md:pb-0 scrollbar-none"
          >
            {displayScreens.map((src, idx) => (
              <div
                key={idx}
                className="shrink-0 w-[72%] sm:w-[46%] md:w-[calc((100%-2rem)/3)] snap-center rounded-lg overflow-hidden shadow-sm border border-stone-200/70 bg-stone-50"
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
            ))}
          </div>

          {/* Mobile scroll dots */}
          {displayScreens.length > 1 && (
            <div className="flex md:hidden items-center justify-center gap-1.5 mt-3">
              {displayScreens.map((_, idx) => (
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
            <Link
              href={`/templates/${slug}`}
              onClick={onClose}
              className="flex-1 py-2.5 px-5 rounded-full border border-[#720E16]/35 text-[#720E16] hover:bg-[#720E16]/5 font-bold text-sm text-center transition whitespace-nowrap"
            >
              View More Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
