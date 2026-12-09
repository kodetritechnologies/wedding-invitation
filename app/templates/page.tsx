"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Eye,
  ArrowRight,
  Search,
  Globe,
  Video,
  FileText,
  SlidersHorizontal,
  X,
  RotateCcw,
  CreditCard,
  Pencil,
  Share2,
  Check,
  MessageCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Play,
} from "lucide-react";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";
import WishlistButton from "@/components/templates/WishlistButton";
import TemplateCard, { fetchPurchasedTemplateSlugs } from "@/components/templates/TemplateCard";
import RazorpayCheckoutModal from "@/components/payment/RazorpayCheckoutModal";

interface CategoryTab {
  id: string;
  label: string;
}

interface TemplateCardItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  format: "website" | "video" | "pdf";
  price: number;
  likesCount?: number;
  badge?: string;
  thumbnail?: string;
  screens?: string[];
  description: string;
  features: string[];
  bgGradient: string;
  accentColor: string;
  demoSlug?: string;
  previewUrl?: string;
  createdAt?: string;
}

const DEFAULT_CATEGORIES: CategoryTab[] = [
  { id: "all", label: "All Celebrations" },
  { id: "wedding", label: "Wedding (विवाह)" },
  { id: "engagement", label: "Engagement (सगाई)" },
  { id: "birthday", label: "Birthday (जन्मदिन)" },
  { id: "anniversary", label: "Anniversary (सालगिरह)" },
  { id: "housewarming", label: "House Warming (गृह प्रवेश)" },
  { id: "reception", label: "Reception (स्वागत समारोह)" },
];

function getCategoryIcon(catId: string, isSelected: boolean) {
  const strokeClass = isSelected ? "text-[#FFF3DA]" : "text-[#720E16]";
  switch (catId) {
    case "wedding":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="14" r="5" />
          <circle cx="16" cy="14" r="5" />
          <path d="M12 6.5l2-2.5 2 2.5-2 2.5z" fill="currentColor" fillOpacity="0.4" />
        </svg>
      );
    case "engagement":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3h12l4 6-10 12L2 9z" />
          <path d="M11 3v6l-4 3" />
          <path d="M13 3v6l4 3" />
        </svg>
      );
    case "birthday":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
          <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
          <path d="M2 21h20" />
          <path d="M12 7v4" />
          <path d="M12 3a1 1 0 0 0 0 2 1 1 0 0 0 0-2" fill="currentColor" />
        </svg>
      );
    case "anniversary":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      );
    case "housewarming":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
    case "reception":
      return (
        <svg className={`w-4 h-4 ${strokeClass}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 22h8" />
          <path d="M12 15v7" />
          <path d="M12 15a5 5 0 0 0 5-5V2H7v8a5 5 0 0 0 5 5Z" />
        </svg>
      );
    default:
      return <Sparkles className={`w-4 h-4 ${strokeClass}`} />;
  }
}

// Format badge helper
function FormatBadge({ format }: { format: "website" | "video" | "pdf" }) {
  const map = {
    website: { label: "Website", icon: Globe, color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    video: { label: "Video", icon: Play, color: "bg-purple-100 text-purple-700 border-purple-200" },
    pdf: { label: "PDF", icon: FileText, color: "bg-blue-100 text-blue-700 border-blue-200" },
  };
  const cfg = map[format];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.color}`}>
      <Icon className="w-2.5 h-2.5" />
      {cfg.label}
    </span>
  );
}

function parseCategoryParam(raw: string | null): string[] {
  if (!raw) return [];
  const parts = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== "all");
  return Array.from(new Set(parts));
}

function parseFormatParam(raw: string | null): ("website" | "video" | "pdf")[] {
  if (!raw) return [];
  const valid = new Set(["website", "video", "pdf"]);
  const parts = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is "website" | "video" | "pdf" => valid.has(s));
  return Array.from(new Set(parts));
}

function TemplatesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    parseCategoryParam(searchParams?.get("category") ?? null)
  );
  const [selectedFormats, setSelectedFormats] = useState<("website" | "video" | "pdf")[]>(() =>
    parseFormatParam(searchParams?.get("format") ?? null)
  );
  const [sortBy, setSortBy] = useState<"featured" | "newest" | "priceAsc" | "priceDesc">("featured");
  const [sortOpen, setSortOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryTabs, setCategoryTabs] = useState<CategoryTab[]>(DEFAULT_CATEGORIES);
  const [dbTemplates, setDbTemplates] = useState<TemplateCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasedSlugs, setPurchasedSlugs] = useState<Set<string>>(new Set());
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [buyModalTemplate, setBuyModalTemplate] = useState<TemplateCardItem | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 12;

  useEffect(() => {
    setSelectedCategories(parseCategoryParam(searchParams?.get("category") ?? null));
    setSelectedFormats(parseFormatParam(searchParams?.get("format") ?? null));
  }, [searchParams]);

  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/public/categories");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.categories) && data.categories.length > 0) {
            const mappedTabs: CategoryTab[] = [
              { id: "all", label: "All Celebrations" },
              ...data.categories.map((c: { slug: string; name: string }) => ({
                id: c.slug.toLowerCase(),
                label: c.name,
              })),
            ];
            setCategoryTabs(mappedTabs);
          }
        }
      } catch {
        // Keep default tabs
      }
    }
    loadCategories();
  }, []);

  useEffect(() => {
    fetchPurchasedTemplateSlugs().then(setPurchasedSlugs);
    async function loadDb() {
      try {
        setLoading(true);
        const res = await fetch("/api/templates");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.templates)) {
            const gradients = [
              "from-[#4a080e] via-[#6e131b] to-[#300509]",
              "from-[#063327] via-[#094d3b] to-[#042019]",
              "from-[#3b1236] via-[#5c1c54] to-[#240a21]",
              "from-[#42210b] via-[#633314] to-[#291304]",
            ];
            const accents = ["#E8B966", "#99F6E4", "#FBCFE8", "#FED7AA"];

            const mapped: TemplateCardItem[] = data.templates.map((t: any, idx: number) => ({
              id: `db-${t._id || t.slug}`,
              slug: t.slug,
              title: t.name,
              category: (t.category || "wedding").toLowerCase(),
              format: (t.format || "website") as "website" | "video" | "pdf",
              price: t.price || 399,
              badge: idx === 0 ? "POPULAR" : idx < 3 ? "NEW" : undefined,
              thumbnail: t.thumbnail,
              screens: Array.isArray(t.screens) ? t.screens : undefined,
              description:
                t.description ||
                "Interactive invitation website with live guest RSVP headcount, Google Maps turn-by-turn navigation, and Vedic motifs.",
              features: [
                "Google Maps Live Navigation",
                "Live RSVP Headcount Tracker",
                "Countdown Timer Clock",
                "WhatsApp 1-Click Share",
              ],
              bgGradient: gradients[idx % gradients.length],
              accentColor: accents[idx % accents.length],
              demoSlug: t.slug,
              previewUrl: `/preview/${encodeURIComponent(t.slug)}`,
              likesCount: t.likesCount || 0,
              createdAt: t.createdAt,
            }));
            setDbTemplates(mapped);
          } else {
            setDbTemplates([]);
          }
        } else {
          setDbTemplates([]);
        }
      } catch {
        setDbTemplates([]);
      } finally {
        setLoading(false);
      }
    }
    loadDb();
  }, []);

  const allTemplates: TemplateCardItem[] = dbTemplates;

  const updateFilterUrl = (cats: string[], fmts: ("website" | "video" | "pdf")[]) => {
    const params = new URLSearchParams();
    if (cats.length > 0) params.set("category", cats.join(","));
    if (fmts.length > 0) params.set("format", fmts.join(","));
    const qs = params.toString();
    router.push(qs ? `/templates?${qs}` : "/templates", { scroll: false });
  };

  const handleToggleCategory = (catId: string) => {
    const normalized = catId.toLowerCase();
    const next =
      normalized === "all"
        ? []
        : selectedCategories.includes(normalized)
          ? selectedCategories.filter((c) => c !== normalized)
          : [...selectedCategories, normalized];
    setSelectedCategories(next);
    updateFilterUrl(next, selectedFormats);
  };

  const handleToggleFormat = (fmt: "all" | "website" | "video" | "pdf") => {
    const next =
      fmt === "all"
        ? []
        : selectedFormats.includes(fmt)
          ? selectedFormats.filter((f) => f !== fmt)
          : [...selectedFormats, fmt];
    setSelectedFormats(next);
    updateFilterUrl(selectedCategories, next);
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSelectedFormats([]);
    setSearchQuery("");
    setSortBy("featured");
    router.push("/templates", { scroll: false });
  };

  const filteredTemplates = useMemo(() => {
    let list = allTemplates.filter((t) => {
      const matchesCategory =
        selectedCategories.length === 0 ||
        selectedCategories.includes(t.category.toLowerCase());
      const matchesFormat =
        selectedFormats.length === 0 || selectedFormats.includes(t.format);
      const matchesSearch =
        searchQuery.trim() === "" ||
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesFormat && matchesSearch;
    });

    if (sortBy === "priceAsc") list = [...list].sort((a, b) => a.price - b.price);
    else if (sortBy === "priceDesc") list = [...list].sort((a, b) => b.price - a.price);
    else if (sortBy === "newest") {
      list = [...list].sort((a, b) => {
        const d1 = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const d2 = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return d2 - d1;
      });
    }
    return list;
  }, [allTemplates, selectedCategories, selectedFormats, searchQuery, sortBy]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allTemplates.length };
    for (const t of allTemplates) {
      const cat = t.category.toLowerCase();
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return counts;
  }, [allTemplates]);

  const formatCounts = useMemo(() => {
    const list =
      selectedCategories.length === 0
        ? allTemplates
        : allTemplates.filter((t) => selectedCategories.includes(t.category.toLowerCase()));
    return {
      all: list.length,
      website: list.filter((t) => t.format === "website").length,
      video: list.filter((t) => t.format === "video").length,
      pdf: list.filter((t) => t.format === "pdf").length,
    };
  }, [allTemplates, selectedCategories]);

  const hasActiveFilters =
    selectedCategories.length > 0 || selectedFormats.length > 0 || searchQuery.trim() !== "";

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategories, selectedFormats, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTemplates.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTemplates = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredTemplates.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredTemplates, safePage]);

  const handlePageChange = (page: number) => {
    const next = Math.max(1, Math.min(page, totalPages));
    setCurrentPage(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 180, behavior: "smooth" });
    }
  };

  // ─── Filter Sidebar ───────────────────────────────────────────────
  const FilterSidebar = () => (
    <div className="space-y-0">

      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-stone-100">
        <div className="flex items-center gap-2.5">
          <svg className="w-5 h-5 text-[#720E16]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M4.5 3h15a1 1 0 0 1 .8 1.6l-5.3 7.07V19a1 1 0 0 1-1.45.9l-4-2A1 1 0 0 1 9 17v-5.33L3.7 4.6A1 1 0 0 1 4.5 3Z"/>
          </svg>
          <span className="font-bold text-xl text-stone-900">Filters</span>
        </div>
        {hasActiveFilters && (
          <button
            onClick={handleResetFilters}
            className="w-8 h-8 flex items-center justify-center rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer transition"
            title="Clear all filters"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── Search ── */}
      <div className="px-5 py-4 border-b border-stone-100">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search theme, style..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2.5 bg-[#FAF4EB] border border-[#EADBCE] rounded-xl text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16]/40 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Occasion / Category ── */}
      <div className="px-5 py-4 border-b border-stone-100">
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-base text-stone-900">Tradition &amp; Culture</span>
          <span className="w-6 h-6 rounded-full bg-[#FCECEE] text-[#720E16] flex items-center justify-center text-sm font-bold leading-none select-none">−</span>
        </div>
        <div className="space-y-1">
          {categoryTabs.map((cat) => {
            const catId = cat.id.toLowerCase();
            const isSelected =
              catId === "all"
                ? selectedCategories.length === 0
                : selectedCategories.includes(catId);
            const count = categoryCounts[cat.id] || 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleToggleCategory(cat.id)}
                className="w-full flex items-center gap-3 py-2 px-1 cursor-pointer group text-left"
              >
                {/* Custom checkbox box */}
                <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-all ${
                  isSelected
                    ? "bg-[#720E16] border-[#720E16]"
                    : "border-stone-300 bg-white group-hover:border-[#720E16]/60"
                }`}>
                  {isSelected && (
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className={`text-sm flex-1 transition-colors ${isSelected ? "text-stone-900 font-semibold" : "text-stone-600 group-hover:text-stone-900"}`}>
                  {cat.label}
                </span>
                <span className="text-xs text-stone-400">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Format ── */}
      <div className="px-5 py-4 border-b border-stone-100">
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-base text-stone-900">Format</span>
          <span className="w-6 h-6 rounded-full bg-[#FCECEE] text-[#720E16] flex items-center justify-center text-sm font-bold leading-none select-none">−</span>
        </div>
        <div className="space-y-1">
          {[
            { id: "all", label: "All Formats", count: formatCounts.all },
            { id: "website", label: "Website", count: formatCounts.website },
            { id: "video", label: "Video", count: formatCounts.video },
            { id: "pdf", label: "PDF / Printable", count: formatCounts.pdf },
          ].map((fmt) => {
            const isSelected =
              fmt.id === "all"
                ? selectedFormats.length === 0
                : selectedFormats.includes(fmt.id as "website" | "video" | "pdf");
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleToggleFormat(fmt.id as any)}
                className="w-full flex items-center gap-3 py-2 px-1 cursor-pointer group text-left"
              >
                <div className={`w-5 h-5 rounded flex items-center justify-center border-2 shrink-0 transition-all ${
                  isSelected
                    ? "bg-[#720E16] border-[#720E16]"
                    : "border-stone-300 bg-white group-hover:border-[#720E16]/60"
                }`}>
                  {isSelected && (
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span className={`text-sm flex-1 transition-colors ${isSelected ? "text-stone-900 font-semibold" : "text-stone-600 group-hover:text-stone-900"}`}>
                  {fmt.label}
                </span>
                <span className="text-xs text-stone-400">({fmt.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── WhatsApp CTA ── */}
      <div className="px-5 py-4 border-b border-stone-100">
        <div className="p-4 rounded-2xl bg-[#FAF4EB] border border-[#EADBCE]">
          <div className="flex items-center gap-2 text-[#720E16] mb-1.5">
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span className="font-bold text-sm">Custom Card Replica</span>
          </div>
          <p className="text-xs text-stone-500 leading-relaxed mb-2.5">
            Already have a printed card? Get exact digital replica in 24h.
          </p>
          <a
            href="https://wa.me/916266021949?text=Namaste!%20Mujhe%20apne%20printed%20card%20ka%20digital%20replica%20banvana%20hai"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#720E16] hover:underline"
          >
            Chat on WhatsApp <ArrowRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* ── Bottom Action Buttons ── */}
      <div className="px-5 py-4 flex gap-3">
        <button
          onClick={handleResetFilters}
          className="flex-1 py-2.5 rounded-full border-2 border-[#720E16] text-[#720E16] font-bold text-sm hover:bg-[#FAF4EB] transition cursor-pointer"
        >
          Clear All
        </button>
        <button
          onClick={() => setMobileFilterOpen(false)}
          className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] text-white font-bold text-sm shadow-sm hover:shadow-md transition cursor-pointer"
        >
          Apply Filters
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF4EB]/60 via-[#FDFBF7] to-white text-stone-900 font-sans flex flex-col">
      <PublicHeader />

      <main className="flex-1 w-full">

        {/* ── HERO BANNER ── */}
        <div className="w-full border-b border-[#c9a96e]/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/Elegant Indian Wedding Invitations.png"
            alt="Wedding Invitation Templates Banner"
            className="w-full object-cover max-h-[280px] sm:max-h-[340px] lg:max-h-[400px]"
          />
        </div>

        {/* ── MAIN CONTENT AREA ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex gap-7 items-start">

            {/* LEFT SIDEBAR (Desktop) */}
            <aside className="hidden lg:block w-64 xl:w-72 shrink-0 sticky top-24">
              <div className="bg-white border border-[#EADBCE] rounded-2xl shadow-sm">
                <FilterSidebar />
              </div>
            </aside>

            {/* RIGHT: Templates Grid */}
            <div className="flex-1 min-w-0">

              {/* Toolbar */}
              <div className="flex flex-row items-center justify-between gap-2 mb-6 bg-white border border-[#EADBCE] rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm">
                <div className="flex items-center gap-3">
                  {/* Mobile Filter Button */}
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF4EB] hover:bg-[#FCECEE] border border-[#EADBCE] text-xs font-bold text-stone-800 cursor-pointer shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#720E16]" />
                    Filters
                    {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-[#720E16]" />}
                  </button>

                  <div className="hidden sm:block text-xs text-stone-500">
                    <span className="font-bold text-base text-stone-900 mr-1">{filteredTemplates.length}</span>
                    {filteredTemplates.length === 1 ? "design found" : "designs found"}
                  </div>
                </div>

                {/* Sort */}
                <div className="relative flex items-center gap-2 text-xs">
                  <span className="text-stone-400 text-[11px]">Sort by:</span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSortOpen((prev) => !prev)}
                      aria-label="Sort designs"
                      className="inline-flex items-center justify-between gap-1.5 bg-[#FAF4EB] hover:bg-[#FCECEE] border border-[#EADBCE] rounded-xl px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs text-stone-800 font-semibold focus:outline-none focus:border-[#720E16]/40 cursor-pointer transition"
                    >
                      <span>
                        {sortBy === "featured"
                          ? "Featured"
                          : sortBy === "newest"
                            ? "Newest"
                            : sortBy === "priceAsc"
                              ? "Price: Low → High"
                              : "Price: High → Low"}
                      </span>
                      <ChevronDown className={`w-3 h-3 text-[#720E16] transition-transform ${sortOpen ? "rotate-180" : ""}`} />
                    </button>

                    {sortOpen && (
                      <>
                        <div className="fixed inset-0 z-20" onClick={() => setSortOpen(false)} />
                        <div className="absolute right-0 mt-1.5 w-40 bg-white border border-[#EADBCE] rounded-xl shadow-lg py-1 z-30">
                          {[
                            { value: "featured", label: "Featured" },
                            { value: "newest", label: "Newest" },
                            { value: "priceAsc", label: "Price: Low → High" },
                            { value: "priceDesc", label: "Price: High → Low" },
                          ].map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setSortBy(opt.value as any);
                                setSortOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 text-[11px] sm:text-xs font-medium transition cursor-pointer ${
                                sortBy === opt.value
                                  ? "bg-[#720E16] text-white font-semibold"
                                  : "text-stone-700 hover:bg-[#FCECEE] hover:text-[#720E16]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Active Filter Chips */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2 mb-5">
                  <span className="text-[11px] font-semibold text-stone-400">Active:</span>
                  {selectedCategories.map((cat) => (
                    <span
                      key={cat}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#720E16]/10 text-xs font-bold text-[#720E16] border border-[#720E16]/20 capitalize"
                    >
                      {cat}
                      <button
                        onClick={() => handleToggleCategory(cat)}
                        className="hover:text-red-700 cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {selectedFormats.map((fmt) => (
                    <span
                      key={fmt}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF4EB] text-xs font-bold text-[#720E16] border border-[#EADBCE] uppercase"
                    >
                      {fmt}
                      <button
                        onClick={() => handleToggleFormat(fmt)}
                        className="hover:text-red-700 cursor-pointer"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  {searchQuery.trim() !== "" && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-xs font-semibold text-stone-700 border border-stone-200">
                      &ldquo;{searchQuery}&rdquo;
                      <button onClick={() => setSearchQuery("")} className="hover:text-red-700 cursor-pointer" title="Clear">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  <button onClick={handleResetFilters} className="text-[11px] font-semibold text-stone-400 hover:text-[#720E16] underline cursor-pointer">
                    Clear all
                  </button>
                </div>
              )}

              {/* ── TEMPLATE CARDS GRID ── */}
              {loading ? (
                <div className="text-center py-28 bg-white rounded-3xl border border-[#EADBCE] shadow-sm">
                  <div className="w-14 h-14 rounded-full bg-[#FAF4EB] flex items-center justify-center mx-auto mb-4 border border-[#EADBCE]">
                    <Sparkles className="w-7 h-7 animate-spin text-[#720E16]" />
                  </div>
                  <p className="text-sm font-bold text-stone-800">Loading Invitation Collection...</p>
                  <p className="text-xs text-stone-400 mt-1">Fetching beautiful designs for you</p>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="text-center py-20 px-8 bg-white rounded-3xl border border-[#EADBCE] shadow-sm space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#FAF4EB] flex items-center justify-center mx-auto border border-[#EADBCE]">
                    <Sparkles className="w-7 h-7 text-[#720E16]" />
                  </div>
                  <h3 className="text-lg font-bold text-stone-900">
                    {selectedCategories.length > 0
                      ? `No designs for "${selectedCategories.join(", ")}" yet`
                      : "No invitation templates published yet"}
                  </h3>
                  <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
                    Our team is working on beautiful designs. Meanwhile, WhatsApp us your printed card for a custom digital replica.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {hasActiveFilters && (
                      <button
                        onClick={handleResetFilters}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        View All Designs
                      </button>
                    )}
                    <a
                      href="https://wa.me/916266021949?text=Namaste!%20Mujhe%20custom%20invitation%20design%20banvana%20hai"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-white text-xs font-bold transition shadow-sm"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Request Custom Design
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
                    {paginatedTemplates.map((item) => (
                      <TemplateCard
                        key={item.id}
                        slug={item.slug}
                        title={item.title}
                        thumbnail={item.thumbnail}
                        screens={item.screens}
                        format={item.format}
                        category={item.category}
                        price={item.price}
                        previewUrl={item.previewUrl}
                        isPurchased={purchasedSlugs.has(item.slug)}
                        likesCount={item.likesCount || 0}
                      />
                    ))}
                  </div>

                  {totalPages > 1 && (
                    <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#EADBCE]">
                      <p className="text-xs sm:text-sm text-stone-600">
                        Showing{" "}
                        <span className="font-semibold text-stone-900">
                          {(safePage - 1) * ITEMS_PER_PAGE + 1}
                        </span>
                        –
                        <span className="font-semibold text-stone-900">
                          {Math.min(safePage * ITEMS_PER_PAGE, filteredTemplates.length)}
                        </span>{" "}
                        of{" "}
                        <span className="font-semibold text-stone-900">
                          {filteredTemplates.length}
                        </span>{" "}
                        designs
                      </p>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage - 1)}
                          disabled={safePage === 1}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#EADBCE] bg-white text-xs font-semibold text-stone-700 hover:bg-[#FAF4EB] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>

                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <button
                            key={page}
                            type="button"
                            onClick={() => handlePageChange(page)}
                            className={`w-8 h-8 rounded-xl text-xs font-bold transition cursor-pointer ${
                              page === safePage
                                ? "bg-[#720E16] text-[#FFF3DA] shadow-xs"
                                : "bg-white border border-[#EADBCE] text-stone-700 hover:bg-[#FAF4EB]"
                            }`}
                          >
                            {page}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => handlePageChange(safePage + 1)}
                          disabled={safePage === totalPages}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#EADBCE] bg-white text-xs font-semibold text-stone-700 hover:bg-[#FAF4EB] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── SECTION 1: Wedding Video, Website, or PDF ── */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 bg-[#FAF4EB]/70 border-t border-[#EADBCE]">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-xl sm:text-3xl font-bold text-[#720E16]">
                Wedding Video, Website, or PDF. Which One Do You Need?
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Choose the format that fits your celebration style, guest list, and sharing preference.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {[
                {
                  title: "Wedding Invitation Video",
                  desc: "Animated royal video invites with music, couple photos, and ceremony details — perfect for WhatsApp status and family groups.",
                },
                {
                  title: "Wedding Invitation Website",
                  desc: "Interactive digital patrika with Google Maps venue links, live RSVP tracking, event schedule, and photo gallery in one shareable link.",
                },
                {
                  title: "Wedding PDF Invitation",
                  desc: "Crisp, high-resolution printable & shareable PDF cards designed for effortless WhatsApp forwarding and traditional keepsakes.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl border border-[#EADBCE] p-5 sm:p-6 shadow-xs space-y-2"
                >
                  <h3 className="font-bold text-base sm:text-lg text-[#720E16]">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECTION 2: How to Create in Just Minutes ── */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white border-t border-[#EADBCE]">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-xl sm:text-3xl font-bold text-[#720E16]">
                How to Create Your Wedding Invitation Online in Just Minutes
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                No design skills needed — pick a template, customize your details, and share instantly.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { step: "1", title: "Choose", desc: "Browse our royal wedding templates across Video, Website, and PDF formats." },
                { step: "2", title: "Personalize", desc: "Add couple names, ceremony dates, venue Google Maps links, and photos." },
                { step: "3", title: "Preview", desc: "Review your invitation live on mobile and desktop before publishing." },
                { step: "4", title: "Download & Share", desc: "Share your link or download your invite to send on WhatsApp." },
              ].map((s) => (
                <div key={s.step} className="flex sm:flex-col items-start sm:items-center sm:text-center gap-4 sm:gap-3 p-4 rounded-2xl bg-[#FAF4EB]/50 border border-[#EADBCE]">
                  <span className="w-9 h-9 rounded-full bg-[#720E16] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-bold text-base sm:text-lg text-stone-900">{s.title}</h3>
                    <p className="text-xs text-stone-600 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── SECTION 3: Why Couples Choose Mangal Patrika ── */}
        <section className="py-12 sm:py-16 px-4 sm:px-6 bg-[#FAF4EB]/70 border-t border-[#EADBCE]">
          <div className="max-w-6xl mx-auto space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <h2 className="text-xl sm:text-3xl font-bold text-[#720E16]">
                Why Couples Choose Mangal Patrika for Digital Invites?
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Crafted for Indian weddings with royal aesthetics, instant sharing, and zero printing hassle.
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {[
                { title: "Ready in 5 Minutes", desc: "Customize and publish your invite in minutes." },
                { title: "Instant Download", desc: "Get your link or PDF immediately after setup." },
                { title: "WhatsApp Ready", desc: "Formatted for 1-click sharing with family & guests." },
                { title: "Google Maps Links", desc: "Guests reach your venue without getting lost." },
                { title: "Live RSVP Tracking", desc: "Track guest confirmations and headcount easily." },
                { title: "Royal Indian Themes", desc: "Traditional motifs, lotus, and heritage designs." },
                { title: "Mobile Optimized", desc: "Looks stunning on every smartphone screen." },
                { title: "Eco-Friendly", desc: "Zero paper waste with timeless digital keepsakes." },
              ].map((feat) => (
                <div key={feat.title} className="bg-white rounded-2xl border border-[#EADBCE] p-4 shadow-xs space-y-1">
                  <h3 className="font-bold text-sm sm:text-base text-[#720E16]">{feat.title}</h3>
                  <p className="text-[11px] sm:text-xs text-stone-600 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Razorpay Modal */}
      <RazorpayCheckoutModal
        isOpen={Boolean(buyModalTemplate)}
        onClose={() => setBuyModalTemplate(null)}
        template={buyModalTemplate}
      />

      {/* Mobile Filter Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 flex transition-visibility duration-300 ${
          mobileFilterOpen ? "pointer-events-auto visible" : "pointer-events-none invisible"
        }`}
        aria-hidden={!mobileFilterOpen}
      >
        <div
          className={`fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
            mobileFilterOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setMobileFilterOpen(false)}
        />
        <div
          className={`relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-5 overflow-y-auto z-10 flex flex-col justify-between transition-transform duration-300 ease-out ${
            mobileFilterOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
            <div>
              <div className="flex items-center justify-between border-b border-[#EADBCE] pb-4 mb-5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#720E16]" />
                  <h3 className="font-bold text-base text-stone-900">Filter Designs</h3>
                </div>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterSidebar />
            </div>
            <div className="pt-5 border-t border-[#EADBCE] mt-5">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 rounded-xl bg-[#720E16] text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                Show {filteredTemplates.length} Results
              </button>
            </div>
          </div>
        </div>

      <PublicFooter />
    </div>
  );
}

export default function TemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-b from-[#FAF4EB] to-white flex items-center justify-center">
          <Sparkles className="w-7 h-7 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <TemplatesContent />
    </Suspense>
  );
}
