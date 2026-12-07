"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  CalendarHeart,
  UserCheck,
  PlusCircle,
  ExternalLink,
  ChevronRight,
  MapPin,
  Calendar,
  Loader2,
  Download,
  Share2,
} from "lucide-react";
import ShareInvitationButton from "@/components/dashboard/ShareInvitationButton";
import OverviewTrackingSection from "@/components/dashboard/OverviewTrackingSection";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";

interface WeddingItem {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  slug: string;
  status: string;
  templateId?: { _id?: string; name?: string; slug?: string; format?: string } | string;
}

export default function DashboardOverviewPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [sharingPdfId, setSharingPdfId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const resWeddings = await fetch("/api/customer/weddings");
        if (resWeddings.ok) {
          const dataW = await resWeddings.json();
          setWeddings(dataW.weddings || []);
        }
      } catch (err) {
        console.error("Failed to load dashboard metrics", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const totalWeddings = weddings.length;
  const publishedWeddings = weddings.filter((w) => w.status === "published").length;
  const draftWeddings = weddings.filter((w) => w.status !== "published").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#720E16]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Action */}
      <div className="flex justify-end">
        <Link
          href="/templates"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition min-h-[44px]"
        >
          <PlusCircle className="w-4 h-4 text-[#EBB95E]" />
          <span>Create Wedding Card</span>
        </Link>
      </div>

      {/* 8 Tracking Stats, Recent Activity & Pending Reminders */}
      <OverviewTrackingSection />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#EADBCE] shadow-xs hover:border-[#D6A64B]/70 hover:shadow-md transition flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs border border-[#D6A64B]/40">
            <CalendarHeart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#6B0D14] leading-none">
              {totalWeddings}
            </p>
            <p className="text-xs font-medium text-stone-600 mt-1.5">
              Total Wedding Cards
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EADBCE] shadow-xs hover:border-[#D6A64B]/70 hover:shadow-md transition flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs border border-[#D6A64B]/40">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#6B0D14] leading-none">
              {publishedWeddings}
            </p>
            <p className="text-xs font-medium text-stone-600 mt-1.5">
              Published Live
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EADBCE] shadow-xs hover:border-[#D6A64B]/70 hover:shadow-md transition flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs border border-[#D6A64B]/40">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-[#6B0D14] leading-none">
              {draftWeddings}
            </p>
            <p className="text-xs font-medium text-stone-600 mt-1.5">
              Draft Cards
            </p>
          </div>
        </div>
      </div>

      {/* Recent Wedding Cards */}
      <div className="relative bg-[#FFFDF9] rounded-2xl border border-[#D6A64B]/40 shadow-xs overflow-visible">
        {/* Top-Center Gold Diamond Ornament */}
        <div
          className="absolute -top-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#FAF6EE] px-2"
          aria-hidden="true"
        >
          <span className="w-1.5 h-1.5 rotate-45 bg-[#D6A64B]" />
          <span className="w-2.5 h-2.5 rotate-45 bg-[#6B0D14] border border-[#D6A64B]" />
          <span className="w-1.5 h-1.5 rotate-45 bg-[#D6A64B]" />
        </div>

        <div className="p-5 sm:p-6 flex items-center justify-between">
          <div className="text-sm sm:text-base font-semibold text-[#6B0D14]">
            Recent Wedding Cards
          </div>
          <Link
            href="/dashboard/weddings"
            className="text-xs font-bold text-[#6B0D14] hover:text-[#4A070C] flex items-center gap-1 transition"
          >
            <span>View All Cards</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {weddings.length === 0 ? (
          <div className="px-6 pb-12 pt-4 text-center space-y-4">
            {/* Royal Maroon & Cream Envelope Illustration */}
            <div className="mx-auto w-28 h-24 flex items-center justify-center">
              <svg viewBox="0 0 120 100" className="w-full h-full drop-shadow-sm" aria-hidden="true">
                {/* Envelope Back */}
                <rect x="16" y="34" width="88" height="54" rx="6" fill="#F3DFC1" stroke="#D6A64B" strokeWidth="1.5" />
                {/* Maroon Invite Card Inside */}
                <rect x="28" y="14" width="64" height="52" rx="5" fill="#6B0D14" stroke="#D6A64B" strokeWidth="1.5" />
                {/* Golden Mandala Emblem */}
                <circle cx="60" cy="36" r="10" fill="none" stroke="#EBB95E" strokeWidth="1.5" />
                <circle cx="60" cy="36" r="4" fill="#EBB95E" />
                {/* Envelope Front Flaps */}
                <path d="M16 36 L60 66 L104 36 L104 82 C104 85 101 88 98 88 L22 88 C19 88 16 85 16 82 Z" fill="#F9ECDA" stroke="#D6A64B" strokeWidth="1.2" />
              </svg>
            </div>
            <p className="text-sm font-bold text-stone-800">No wedding cards yet</p>
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs sm:text-sm font-semibold rounded-full border border-[#D6A64B]/50 shadow-sm transition min-h-[44px]"
            >
              <PlusCircle className="w-4 h-4 text-[#EBB95E]" />
              <span>Create First Wedding Card</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-[#EADBCE]/70">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3 px-5">Couple</th>
                  <th className="py-3 px-4 whitespace-nowrap">Wedding Date</th>
                  <th className="py-3 px-4">Venue</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {weddings.slice(0, 10).map((wedding) => {
                  const formattedDate = wedding.weddingDate
                    ? new Date(wedding.weddingDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";

                  return (
                    <tr key={wedding._id} className="hover:bg-[#FAF4EB]/50 transition">
                      <td className="py-3.5 px-5 font-semibold text-[#6B0D14] whitespace-nowrap">
                        {wedding.brideName} &amp; {wedding.groomName}
                      </td>

                      <td className="py-3.5 px-4 text-stone-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>{formattedDate}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-stone-600">
                        {wedding.venue ? (
                          <span className="inline-flex items-center gap-1.5 min-w-[140px]">
                            <MapPin className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                            <span>{wedding.venue}</span>
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                            wedding.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {wedding.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2.5">
                          {wedding.slug &&
                            (typeof wedding.templateId === "object" &&
                            wedding.templateId?.format === "pdf" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={sharingPdfId === wedding._id}
                                  onClick={async () => {
                                    setSharingPdfId(wedding._id);
                                    try {
                                      await shareWeddingCardPdf(
                                        `/api/public/wedding/${encodeURIComponent(wedding.slug)}/render`,
                                        `${wedding.slug}-invitation.pdf`,
                                        wedding.title || `${wedding.brideName} & ${wedding.groomName}`
                                      );
                                    } finally {
                                      setSharingPdfId(null);
                                    }
                                  }}
                                  title="Share PDF"
                                  className="w-8 h-8 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white inline-flex items-center justify-center transition cursor-pointer shrink-0 disabled:opacity-60"
                                >
                                  {sharingPdfId === wedding._id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Share2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={downloadingPdfId === wedding._id}
                                  onClick={async () => {
                                    setDownloadingPdfId(wedding._id);
                                    try {
                                      await downloadWeddingCardPdf(
                                        `/api/public/wedding/${encodeURIComponent(wedding.slug)}/render`,
                                        `${wedding.slug}-invitation.pdf`
                                      );
                                    } finally {
                                      setDownloadingPdfId(null);
                                    }
                                  }}
                                  className="px-3.5 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                                >
                                  {downloadingPdfId === wedding._id ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Download className="w-3 h-3" />
                                  )}
                                  <span>
                                    {downloadingPdfId === wedding._id ? "Generating..." : "Download PDF"}
                                  </span>
                                </button>
                              </>
                            ) : (
                              <>
                                <ShareInvitationButton
                                  slug={wedding.slug}
                                  title={wedding.title || `${wedding.brideName} & ${wedding.groomName}`}
                                  variant="icon"
                                />
                                <a
                                  href={`/w/${wedding.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3.5 py-1.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs font-medium text-stone-700 inline-flex items-center gap-1.5 transition"
                                >
                                  <span>Preview</span>
                                  <ExternalLink className="w-3 h-3 text-[#D6A64B]" />
                                </a>
                              </>
                            ))}

                          <Link
                            href={`/dashboard/weddings/${wedding._id}`}
                            className="px-3.5 py-1.5 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] border border-[#D6A64B]/50 text-xs font-semibold inline-flex items-center gap-1 transition shadow-xs"
                          >
                            <span>RSVP Details</span>
                            <ChevronRight className="w-3 h-3 text-[#EBB95E]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
