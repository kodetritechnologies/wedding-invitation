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
} from "lucide-react";

interface WeddingItem {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  slug: string;
  status: string;
}

export default function DashboardOverviewPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [userName, setUserName] = useState<string>("Welcome");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [resWeddings, resMe] = await Promise.all([
          fetch("/api/admin/weddings"),
          fetch("/api/auth/me"),
        ]);
        if (resWeddings.ok) {
          const dataW = await resWeddings.json();
          setWeddings(dataW.weddings || []);
        }
        if (resMe.ok) {
          const dataM = await resMe.json();
          if (dataM.success && dataM.user?.name) {
            setUserName(dataM.user.name);
          }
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
      {/* Top Welcome Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-stone-700">
            Welcome Back,
          </p>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#6B0D14] tracking-tight">
              {userName}
            </h1>
            <div className="hidden sm:block h-[1.5px] w-20 bg-gradient-to-r from-[#D6A64B] to-transparent" />
          </div>
          <p className="text-xs sm:text-sm text-stone-600">
            Manage your wedding invitations, track engagement and explore designs.
          </p>
        </div>

        <Link
          href="/dashboard/weddings"
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-bold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition min-h-[44px]"
        >
          <PlusCircle className="w-4 h-4 text-[#EBB95E]" />
          <span>Create Wedding Card</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDF9] rounded-2xl p-5 border border-[#D6A64B]/40 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs">
            <CalendarHeart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-stone-900 leading-none">
              {totalWeddings}
            </p>
            <p className="text-xs font-medium text-stone-600 mt-1.5">
              Total Wedding Cards
            </p>
          </div>
        </div>

        <div className="bg-[#FFFDF9] rounded-2xl p-5 border border-[#D6A64B]/40 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-stone-900 leading-none">
              {publishedWeddings}
            </p>
            <p className="text-xs font-semibold text-[#6B0D14] mt-1.5">
              Published Live
            </p>
          </div>
        </div>

        <div className="bg-[#FFFDF9] rounded-2xl p-5 border border-[#D6A64B]/40 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-stone-900 leading-none">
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
          <h2 className="text-lg sm:text-xl font-bold text-[#6B0D14]">
            Recent Wedding Cards
          </h2>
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
              href="/dashboard/weddings"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs sm:text-sm font-bold rounded-full border border-[#D6A64B]/50 shadow-sm transition min-h-[44px]"
            >
              <PlusCircle className="w-4 h-4 text-[#EBB95E]" />
              <span>Create First Wedding Card</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {weddings.slice(0, 10).map((wedding) => {
              const formattedDate = wedding.weddingDate
                ? new Date(wedding.weddingDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—";

              return (
                <div
                  key={wedding._id}
                  className="p-4 hover:bg-gray-50 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-bold text-gray-900">
                        {wedding.brideName} &amp; {wedding.groomName}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                          wedding.status === "published"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {wedding.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {formattedDate}
                      </span>
                      {wedding.venue && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {wedding.venue}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {wedding.slug && (
                      <a
                        href={`/w/${wedding.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                      >
                        <span>Preview</span>
                        <ExternalLink className="w-3 h-3 text-gray-400" />
                      </a>
                    )}

                    <Link
                      href={`/dashboard/weddings/${wedding._id}`}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-medium flex items-center gap-1"
                    >
                      <span>RSVP Details</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
