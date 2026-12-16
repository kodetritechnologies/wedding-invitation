"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { fetchPublicSettings } from "@/lib/publicDataCache";

const SESSION_DISMISS_KEY = "mp_website_banner_dismissed";

interface PopupBannerData {
  enabled: boolean;
  imageUrl: string;
  linkUrl?: string;
}

function isExcludedPath(pathname: string | null): boolean {
  if (!pathname) return true;
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/w/") ||
    pathname.startsWith("/preview")
  );
}

export default function WebsiteBannerModal() {
  const pathname = usePathname();
  const [banner, setBanner] = useState<PopupBannerData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    try {
      sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const excluded = isExcludedPath(pathname);

  useEffect(() => {
    if (excluded) {
      return;
    }

    try {
      if (sessionStorage.getItem(SESSION_DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // ignore storage errors
    }

    let cancelled = false;

    async function loadBanner() {
      try {
        const data = await fetchPublicSettings();
        if (cancelled) return;

        const popup = data?.settings?.popupBanner as PopupBannerData | undefined;
        if (popup?.enabled && popup.imageUrl?.trim()) {
          setBanner({
            enabled: true,
            imageUrl: popup.imageUrl.trim(),
            linkUrl: popup.linkUrl?.trim() || "",
          });
          setIsOpen(true);
        }
      } catch {
        // fail silently on banner fetch
      }
    }

    loadBanner();

    return () => {
      cancelled = true;
    };
  }, [excluded]);

  useEffect(() => {
    if (!isOpen || excluded) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, excluded, handleClose]);

  if (!isOpen || !banner || excluded) {
    return null;
  }

  const imageElement = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={banner.imageUrl}
      alt="Promotional Banner"
      className="block max-w-full w-auto h-auto max-h-[82vh] object-contain rounded-2xl shadow-2xl select-none"
    />
  );

  const hasLink = Boolean(banner.linkUrl);
  const isInternalLink = Boolean(banner.linkUrl && banner.linkUrl.startsWith("/"));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Website Announcement Banner"
      onClick={handleClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-[1.5px] p-4 animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative inline-block max-w-[92vw] sm:max-w-2xl"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close banner"
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white shadow-md border border-white/25 flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {hasLink ? (
          isInternalLink ? (
            <Link
              href={banner.linkUrl!}
              onClick={handleClose}
              className="block focus:outline-none"
            >
              {imageElement}
            </Link>
          ) : (
            <a
              href={banner.linkUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClose}
              className="block focus:outline-none"
            >
              {imageElement}
            </a>
          )
        ) : (
          imageElement
        )}
      </div>
    </div>
  );
}
