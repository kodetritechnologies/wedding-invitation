"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Trash2,
  Check,
  X,
  Loader2,
  Search,
  Phone,
  MessageSquare,
  Calendar,
  Clock,
  Inbox,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface EnquiryItem {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  role?: string;
  eventDate?: string;
  message: string;
  createdAt: string;
}

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function EnquiriesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);
  const initialSearch = searchParams?.get("search") ?? "";

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [successMsg, setSuccessMsg] = useState("");
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const didMountRef = useRef(false);

  const fetchEnquiries = useCallback(async (targetPage = page) => {
    try {
      setLoading(true);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "10",
        search: searchQuery,
      });

      const res = await fetch(`/api/admin/enquiries?${params.toString()}`, {
        headers,
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        setEnquiries(data.enquiries || []);
        if (data.pagination) {
          setPage(data.pagination.page);
          setTotalPages(data.pagination.totalPages);
          setTotalRecords(data.pagination.total);
        }
      }
    } catch (err) {
      console.error("Failed to load enquiries", err);
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery]);

  // Debounced search
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      fetchEnquiries(page);
      return;
    }
    const timer = setTimeout(() => {
      setPage(1);
      fetchEnquiries(1);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    const qs = params.toString();
    router.replace(qs ? `/admin/enquiries?${qs}` : "/admin/enquiries", { scroll: false });
  }, [page, searchQuery, router]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete enquiry from "${name}"?`)) {
      return;
    }

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      if (res.ok) {
        setEnquiries((prev) => prev.filter((item) => item._id !== id));
        setSuccessMsg("Enquiry deleted successfully!");
        setTimeout(() => setSuccessMsg(""), 3000);
        fetchEnquiries(page);
      }
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      fetchEnquiries(newPage);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const cleanPhoneForWa = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Mail className="w-5 h-5 text-amber-400" />
            Client Enquiries &amp; Messages
          </h2>
        </div>
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Search Bar & Total Count */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        {/* Search Input */}
        <div className="relative min-w-[260px] max-w-sm w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, email..."
            className="w-full pl-9 pr-8 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-hidden focus:border-amber-500 transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs text-zinc-400">
          Total Inquiries: <span className="font-bold text-white">{totalRecords}</span>
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            <p className="text-xs text-zinc-400">Loading enquiries...</p>
          </div>
        ) : enquiries.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 text-xs flex flex-col items-center justify-center gap-2">
            <Inbox className="w-8 h-8 text-zinc-600" />
            <p>No enquiries found for the selected filter.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-950/70 border-b border-zinc-800 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Message</th>
                    <th className="py-3 px-4 whitespace-nowrap">Received</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 text-xs">
                  {enquiries.map((item) => {
                    const waNumber = cleanPhoneForWa(item.phone);

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-zinc-800/40 transition"
                      >
                        {/* Client */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-col gap-1 min-w-[140px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-white text-xs sm:text-sm">
                                {item.name}
                              </span>
                              {item.role && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-800 text-amber-400 border border-zinc-700 capitalize">
                                  {item.role}
                                </span>
                              )}
                            </div>
                            {item.eventDate && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                                <Calendar className="w-3 h-3 text-amber-500 shrink-0" />
                                <span>Event: {item.eventDate}</span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="flex flex-col gap-1 min-w-[150px] text-zinc-300">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                              <Phone className="w-3 h-3 text-amber-500 shrink-0" />
                              {item.phone}
                            </span>
                            {item.email && (
                              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-400 break-all">
                                <Mail className="w-3 h-3 text-zinc-500 shrink-0" />
                                {item.email}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Message */}
                        <td className="py-3.5 px-4 align-top max-w-sm">
                          <p
                            title={item.message}
                            className="text-zinc-300 leading-relaxed whitespace-pre-wrap line-clamp-3 min-w-[200px]"
                          >
                            {item.message}
                          </p>
                        </td>

                        {/* Received */}
                        <td className="py-3.5 px-4 align-top whitespace-nowrap text-[11px] text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
                            <span>{formatDate(item.createdAt)}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <a
                              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                                `Namaste ${item.name}, thank you for reaching out to Mangal Patrika regarding your wedding invitation inquiry.`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="WhatsApp Reply"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">WhatsApp</span>
                            </a>

                            <a
                              href={`tel:${item.phone}`}
                              title="Call"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-[11px] font-medium transition"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span className="hidden xl:inline">Call</span>
                            </a>

                            <button
                              onClick={() => handleDelete(item._id, item.name)}
                              className="p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition cursor-pointer"
                              title="Delete enquiry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400 bg-zinc-950/40">
              <span>
                Showing <span className="font-semibold text-white">{startRecord}</span> to{" "}
                <span className="font-semibold text-white">{endRecord}</span> of{" "}
                <span className="font-semibold text-white">{totalRecords}</span> enquiries
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <span className="px-2 text-zinc-300 font-medium">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function SuperAdminEnquiriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </div>
      }
    >
      <EnquiriesContent />
    </Suspense>
  );
}
