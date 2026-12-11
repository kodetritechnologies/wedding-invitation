"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarHeart,
  Plus,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Download,
  Loader2,
  Share2,
  Sparkles,
  Rocket,
  Pencil,
} from "lucide-react";
import ShareInvitationButton from "@/components/dashboard/ShareInvitationButton";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";

interface WeddingItem {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  city: string;
  slug: string;
  status: string;
  clientId?: {
    name: string;
  };
  templateId?: {
    _id?: string;
    name?: string;
    slug?: string;
    format?: string;
  } | string;
}

interface PurchasedTemplateItem {
  _id: string;
  orderId?: string;
  templateSlug: string;
  templateTitle?: string;
  format?: string;
  createdAt?: string;
}

export default function WeddingsPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [purchasedTemplates, setPurchasedTemplates] = useState<PurchasedTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [sharingPdfId, setSharingPdfId] = useState<string | null>(null);
  const [publishingSlug, setPublishingSlug] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const loadData = async (targetPage = page) => {
    try {
      setLoading(true);
      const [resW, resO] = await Promise.all([
        fetch(`/api/customer/weddings?page=${targetPage}&limit=10`, { credentials: "include" }),
        fetch("/api/orders/my-orders", { credentials: "include" }),
      ]);
      const dataW = await resW.json();
      const dataO = resO.ok ? await resO.json() : null;

      const loadedWeddings: WeddingItem[] = dataW.success ? dataW.weddings || [] : [];
      if (dataW.success) {
        setWeddings(loadedWeddings);
        if (dataW.pagination) {
          setPage(dataW.pagination.page);
          setTotalPages(dataW.pagination.totalPages);
          setTotalRecords(dataW.pagination.total);
        }
      }

      if (dataO?.success && Array.isArray(dataO.orders)) {
        const publishedTemplateSlugs = new Set(
          loadedWeddings
            .map((w) => (typeof w.templateId === "object" ? w.templateId?.slug : undefined))
            .filter(Boolean) as string[]
        );
        const seen = new Set<string>();
        const unpublished: PurchasedTemplateItem[] = [];
        for (const ord of dataO.orders) {
          const slug = String(ord.templateSlug || "").trim();
          if (
            ord.status === "paid" &&
            slug &&
            !publishedTemplateSlugs.has(slug) &&
            !seen.has(slug)
          ) {
            seen.add(slug);
            unpublished.push({
              _id: ord._id,
              orderId: ord.orderId || ord.orderNumber,
              templateSlug: slug,
              templateTitle: ord.templateTitle,
              format: ord.format,
              createdAt: ord.createdAt,
            });
          }
        }
        setPurchasedTemplates(unpublished);
      }
    } catch (err) {
      console.error("Failed to load weddings", err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPublish = async (item: PurchasedTemplateItem) => {
    const slug = item.templateSlug;
    setPublishNotice(null);

    let draft: Record<string, any> | null = null;
    try {
      const raw =
        localStorage.getItem(`mangal_draft_${slug}`) ||
        localStorage.getItem(`shaadi_draft_${slug}`);
      if (raw) draft = JSON.parse(raw);
    } catch {
      draft = null;
    }

    const dyn = draft?.dynamicFieldsData || {};
    const groomName = String(draft?.basicInfo?.groomName || dyn.groomName || dyn.groom_name || "").trim();
    const brideName = String(draft?.basicInfo?.brideName || dyn.brideName || dyn.bride_name || "").trim();

    if (!groomName || !brideName) {
      window.location.href = `/customize/${encodeURIComponent(slug)}`;
      return;
    }

    setPublishingSlug(slug);
    try {
      const res = await fetch("/api/orders/publish-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          templateSlug: slug,
          customerData: {
            ...dyn,
            groomName,
            brideName,
            groom_name: groomName,
            bride_name: brideName,
            side: draft?.basicInfo?.side || "groom",
            hashtag: draft?.basicInfo?.weddingHashtag || "",
            events: Array.isArray(draft?.eventsList) ? draft.eventsList : [],
            rsvp: draft?.rsvpInfo || {},
            parents: draft?.parentsInfo || {},
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPublishNotice(`${item.templateTitle || slug} published successfully!`);
        await loadData(1);
      } else {
        setPublishNotice(data.error || "Please customize your card details before publishing.");
      }
    } catch {
      setPublishNotice("Failed to publish. Please try from Customize & Publish.");
    } finally {
      setPublishingSlug(null);
    }
  };

  useEffect(() => {
    loadData(1);
  }, []);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadData(newPage);
    }
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#6B0D14] tracking-tight">
            My Wedding Cards
          </h1>
          <div className="hidden sm:block h-[1.5px] w-16 bg-gradient-to-r from-[#D6A64B] to-transparent" />
        </div>

        <Link
          href="/templates"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#EBB95E]" />
          <span>Create Wedding Card</span>
        </Link>
      </div>

      {/* Purchased Templates Ready to Publish */}
      {!loading && purchasedTemplates.length > 0 && (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#D6A64B]/45 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#720E16]">
                <Sparkles className="w-3.5 h-3.5 text-[#D6A64B]" />
                Purchased Templates
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-[#6B0D14]">
                Ready to Customize &amp; Publish ({purchasedTemplates.length})
              </h2>
            </div>
            {publishNotice && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                {publishNotice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {purchasedTemplates.map((item) => {
              const fmt = (item.format || "website").toLowerCase();
              const isPublishing = publishingSlug === item.templateSlug;
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl border border-[#EADBCE] p-4 flex flex-col justify-between gap-4 hover:border-[#D6A64B]/70 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-[#6B0D14] line-clamp-1">
                        {item.templateTitle || item.templateSlug}
                      </h3>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {item.orderId ? `Order: ${item.orderId}` : "Paid Template"}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] shrink-0">
                      {fmt}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/customize/${encodeURIComponent(item.templateSlug)}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-[#720E16]/35 text-[#720E16] hover:bg-[#FAF4EB] text-xs font-semibold transition whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Customize</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isPublishing}
                      onClick={() => handleQuickPublish(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-[#FFF3DA] text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isPublishing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Rocket className="w-3.5 h-3.5 text-[#EBB95E]" />
                      )}
                      <span>{isPublishing ? "Publishing..." : "Publish Now"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading wedding cards...</div>
      ) : weddings.length === 0 && purchasedTemplates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] mx-auto flex items-center justify-center">
            <CalendarHeart className="w-6 h-6 text-[#D6A64B]" />
          </div>
          <p className="text-sm font-semibold text-stone-800">No wedding cards yet</p>
        </div>
      ) : weddings.length > 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3.5 px-4">Couple</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Wedding Date</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {weddings.map((w) => {
                  const formattedDate = new Date(w.weddingDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });
                  const templateFormat = (
                    (typeof w.templateId === "object" && w.templateId?.format) ||
                    "website"
                  ).toLowerCase();
                  const isPdf = templateFormat === "pdf";

                  return (
                    <tr key={w._id} className="hover:bg-[#FAF4EB]/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="min-w-[170px]">
                          <span className="font-semibold text-[#6B0D14] text-xs sm:text-sm block">
                            {w.brideName} &amp; {w.groomName}
                          </span>
                          {w.clientId?.name && (
                            <span className="text-[11px] text-stone-500">
                              Family: {w.clientId.name}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
                            templateFormat === "pdf"
                              ? "bg-rose-50 text-[#6B0D14] border-rose-200"
                              : templateFormat === "video"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-[#FAF4EB] text-stone-700 border-[#EADBCE]"
                          }`}
                        >
                          {templateFormat}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-stone-700 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>{formattedDate}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-stone-600">
                        <span className="inline-flex items-center gap-1.5 min-w-[150px]">
                          <MapPin className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>
                            {w.venue}, {w.city}
                          </span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full ${
                            w.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3">
                          {isPdf ? (
                            <>
                              <button
                                type="button"
                                disabled={sharingPdfId === w._id}
                                onClick={async () => {
                                  setSharingPdfId(w._id);
                                  try {
                                    await shareWeddingCardPdf(
                                      `/api/public/wedding/${encodeURIComponent(w.slug)}/render`,
                                      `${w.slug}-invitation.pdf`,
                                      w.title || `${w.brideName} & ${w.groomName}`
                                    );
                                  } finally {
                                    setSharingPdfId(null);
                                  }
                                }}
                                title="Share PDF"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                              >
                                {sharingPdfId === w._id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Share2 className="w-3 h-3" />
                                )}
                                <span>{sharingPdfId === w._id ? "Preparing..." : "Share PDF"}</span>
                              </button>
                              <button
                                type="button"
                                disabled={downloadingPdfId === w._id}
                                onClick={async () => {
                                  setDownloadingPdfId(w._id);
                                  try {
                                    await downloadWeddingCardPdf(
                                      `/api/public/wedding/${encodeURIComponent(w.slug)}/render`,
                                      `${w.slug}-invitation.pdf`
                                    );
                                  } finally {
                                    setDownloadingPdfId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                              >
                                {downloadingPdfId === w._id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Download className="w-3 h-3" />
                                )}
                                <span>{downloadingPdfId === w._id ? "Generating..." : "Download PDF"}</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <ShareInvitationButton
                                slug={w.slug}
                                title={w.title || `${w.brideName} & ${w.groomName}`}
                                variant="icon"
                              />
                              <a
                                href={`/w/${w.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-stone-600 hover:text-[#6B0D14] inline-flex items-center gap-1 transition"
                              >
                                <span>View</span>
                                <ExternalLink className="w-3.5 h-3.5 text-[#D6A64B]" />
                              </a>
                            </>
                          )}

                          <Link
                            href={`/dashboard/weddings/${w._id}`}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs transition"
                          >
                            <span>Manage Hub</span>
                            <ChevronRight className="w-3.5 h-3.5 text-[#EBB95E]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center justify-between text-xs text-gray-500 shadow-xs">
          <span>
            Showing <span className="font-semibold text-gray-800">{startRecord}</span> to{" "}
            <span className="font-semibold text-gray-800">{endRecord}</span> of{" "}
            <span className="font-semibold text-gray-800">{totalRecords}</span> wedding cards
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <span className="px-2 font-medium text-gray-700">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
