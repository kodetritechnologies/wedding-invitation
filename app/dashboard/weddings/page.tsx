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
} from "lucide-react";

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
}

export default function WeddingsPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const loadData = async (targetPage = page) => {
    try {
      setLoading(true);
      const resW = await fetch(`/api/customer/weddings?page=${targetPage}&limit=10`);
      const dataW = await resW.json();

      if (dataW.success) {
        setWeddings(dataW.weddings || []);
        if (dataW.pagination) {
          setPage(dataW.pagination.page);
          setTotalPages(dataW.pagination.totalPages);
          setTotalRecords(dataW.pagination.total);
        }
      }
    } catch (err) {
      console.error("Failed to load weddings", err);
    } finally {
      setLoading(false);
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

      {/* Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading wedding cards...</div>
      ) : weddings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] mx-auto flex items-center justify-center">
            <CalendarHeart className="w-6 h-6 text-[#D6A64B]" />
          </div>
          <p className="text-sm font-semibold text-stone-800">No wedding cards yet</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3.5 px-4">Couple</th>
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
                          <a
                            href={`/w/${w.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-stone-600 hover:text-[#6B0D14] inline-flex items-center gap-1 transition"
                          >
                            <span>View</span>
                            <ExternalLink className="w-3.5 h-3.5 text-[#D6A64B]" />
                          </a>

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
      )}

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
