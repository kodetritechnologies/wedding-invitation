"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ExternalLink, Loader2, ChevronLeft, ChevronRight, Filter, Trash2, QrCode, X, Upload } from "lucide-react";
import { notify } from "@/lib/toast";
import { compressImageToDataUrl } from "@/lib/draftStorage";

interface WeddingRecord {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue?: string;
  city?: string;
  slug: string;
  status: "draft" | "published" | "archived";
  settings?: {
    shagunEnabled?: boolean;
    shagunQrUrl?: string;
    shagunUpiId?: string;
    shagunLabel?: string;
  };
  createdAt: string;
}

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function WeddingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);
  const initialSearch = searchParams?.get("search") ?? "";
  const initialStatus = searchParams?.get("status") ?? "all";

  const [weddings, setWeddings] = useState<WeddingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const didMountFilterRef = useRef(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingShagunId, setTogglingShagunId] = useState<string | null>(null);
  const [shagunModalWedding, setShagunModalWedding] = useState<WeddingRecord | null>(null);
  const [shagunForm, setShagunForm] = useState({
    shagunEnabled: false,
    shagunQrUrl: "",
    shagunUpiId: "",
    shagunLabel: "Shagun & Blessings",
  });
  const [savingShagun, setSavingShagun] = useState(false);
  const [siteDefaultShagun, setSiteDefaultShagun] = useState({
    qrUrl: "",
    upiId: "",
    label: "Shagun & Blessings",
  });

  useEffect(() => {
    const loadDefaultShagun = async () => {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_super_admin_token")
            : null;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch("/api/admin/settings", { headers, credentials: "include" });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.settings?.defaultShagun) {
          setSiteDefaultShagun({
            qrUrl: data.settings.defaultShagun.qrUrl || "",
            upiId: data.settings.defaultShagun.upiId || "",
            label: data.settings.defaultShagun.label || "Shagun & Blessings",
          });
        }
      } catch {
        // ignore
      }
    };
    void loadDefaultShagun();
  }, []);

  const fetchWeddings = useCallback(async (targetPage = page) => {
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
        status: statusFilter,
      });

      const res = await fetch(`/api/admin/weddings?${params.toString()}`, {
        headers,
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json();
        setWeddings(data.weddings || []);
        if (data.pagination) {
          setPage(data.pagination.page);
          setTotalPages(data.pagination.totalPages);
          setTotalRecords(data.pagination.total);
        }
      }
    } catch (err) {
      console.error("Failed to load weddings", err);
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, statusFilter]);

  // Debounced search / filter change (skip resetting page on initial mount so ?page= persists on reload)
  useEffect(() => {
    if (!didMountFilterRef.current) {
      didMountFilterRef.current = true;
      fetchWeddings(page);
      return;
    }
    const timer = setTimeout(() => {
      setPage(1);
      fetchWeddings(1);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    const qs = params.toString();
    router.replace(qs ? `/admin/weddings?${qs}` : "/admin/weddings", { scroll: false });
  }, [page, statusFilter, searchQuery, router]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      fetchWeddings(newPage);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (
      !confirm(
        `Are you sure you want to permanently delete "${title}"? This will also remove its events and guest RSVPs.`
      )
    ) {
      return;
    }

    try {
      setDeletingId(id);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/weddings/${id}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify.error(data.error || "Failed to delete wedding");
        return;
      }

      const nextPage = weddings.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await fetchWeddings(nextPage);
      notify.success("Wedding deleted successfully");
    } catch (err) {
      console.error("Failed to delete wedding", err);
      notify.error("Failed to delete wedding");
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleShagun = async (w: WeddingRecord) => {
    const nextEnabled = !w.settings?.shagunEnabled;
    const hasPaymentInfo = Boolean(
      w.settings?.shagunQrUrl ||
        w.settings?.shagunUpiId ||
        siteDefaultShagun.qrUrl ||
        siteDefaultShagun.upiId
    );
    if (nextEnabled && !hasPaymentInfo) {
      openShagunModal(w, true);
      return;
    }

    try {
      setTogglingShagunId(w._id);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/weddings/${w._id}`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify({ shagunEnabled: nextEnabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        notify.error(data.error || "Failed to update Shagun setting");
        return;
      }
      setWeddings((prev) =>
        prev.map((item) =>
          item._id === w._id
            ? { ...item, settings: { ...item.settings, shagunEnabled: nextEnabled } }
            : item
        )
      );
      notify.success(`Shagun ${nextEnabled ? "enabled" : "disabled"}`);
    } catch {
      notify.error("Failed to update Shagun setting");
    } finally {
      setTogglingShagunId(null);
    }
  };

  const openShagunModal = (w: WeddingRecord, forceEnable = false) => {
    setShagunModalWedding(w);
    setShagunForm({
      shagunEnabled: forceEnable ? true : Boolean(w.settings?.shagunEnabled),
      shagunQrUrl: w.settings?.shagunQrUrl || "",
      shagunUpiId: w.settings?.shagunUpiId || "",
      shagunLabel: w.settings?.shagunLabel || "Shagun & Blessings",
    });
  };

  const handleShagunQrUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 600, 0.85);
    if (dataUrl) {
      setShagunForm((prev) => ({ ...prev, shagunQrUrl: dataUrl }));
    }
  };

  const handleSaveShagunModal = async () => {
    if (!shagunModalWedding) return;
    try {
      setSavingShagun(true);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/weddings/${shagunModalWedding._id}`, {
        method: "PATCH",
        headers,
        credentials: "include",
        body: JSON.stringify(shagunForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        notify.error(data.error || "Failed to save Shagun settings");
        return;
      }
      setWeddings((prev) =>
        prev.map((item) =>
          item._id === shagunModalWedding._id
            ? { ...item, settings: { ...item.settings, ...shagunForm } }
            : item
        )
      );
      notify.success("Shagun settings saved");
      setShagunModalWedding(null);
    } catch {
      notify.error("Failed to save Shagun settings");
    } finally {
      setSavingShagun(false);
    }
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">All Wedding Invitations</h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by couple, city, slug..."
              className="pl-9 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-300">
            <Filter className="w-3.5 h-3.5 text-zinc-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs text-zinc-300 focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-zinc-900">All Statuses</option>
              <option value="published" className="bg-zinc-900">Published</option>
              <option value="draft" className="bg-zinc-900">Draft</option>
              <option value="archived" className="bg-zinc-900">Archived</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            <p className="text-xs text-zinc-400">Loading weddings...</p>
          </div>
        ) : weddings.length === 0 ? (
          <div className="p-12 text-center text-xs text-zinc-500">
            No wedding invitations found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="bg-zinc-950 text-zinc-400 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Title &amp; Couple</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Shagun QR</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {weddings.map((w) => (
                    <tr key={w._id} className="hover:bg-zinc-800/40">
                      <td className="py-3 px-4">
                        <p className="font-medium text-white">{w.title}</p>
                        <p className="text-[11px] text-zinc-400">
                          {w.groomName} &amp; {w.brideName}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-zinc-300">{w.city || "—"}</td>
                      <td className="py-3 px-4 text-zinc-400">
                        {w.weddingDate
                          ? new Date(w.weddingDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${
                            w.status === "published"
                              ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                              : "bg-zinc-800 text-zinc-300 border-zinc-700"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(w.settings?.shagunEnabled)}
                            disabled={togglingShagunId === w._id}
                            onClick={() => handleToggleShagun(w)}
                            title={w.settings?.shagunEnabled ? "Turn OFF Shagun" : "Turn ON Shagun"}
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                              w.settings?.shagunEnabled ? "bg-emerald-500" : "bg-zinc-700"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                w.settings?.shagunEnabled ? "translate-x-4.5" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => openShagunModal(w)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] transition cursor-pointer"
                            title="Configure Shagun QR / UPI"
                          >
                            <QrCode className="w-3 h-3 text-amber-400" />
                            <span>QR</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/w/${w.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs transition cursor-pointer"
                          >
                            <span>Preview</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(w._id, w.title)}
                            disabled={deletingId === w._id}
                            title="Delete wedding"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/70 text-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {deletingId === w._id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="px-4 py-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400 bg-zinc-950/60">
              <span>
                Showing <span className="font-semibold text-white">{startRecord}</span> to{" "}
                <span className="font-semibold text-white">{endRecord}</span> of{" "}
                <span className="font-semibold text-white">{totalRecords}</span> invitations
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs"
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
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {shagunModalWedding && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Shagun Payment Settings</h3>
                <p className="text-[11px] text-zinc-400">{shagunModalWedding.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setShagunModalWedding(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-950 border border-zinc-800">
              <div>
                <p className="text-xs font-semibold text-white">Enable Shagun on Card</p>
                <p className="text-[11px] text-zinc-400">
                  Show QR code at the bottom of the invitation
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={shagunForm.shagunEnabled}
                onClick={() =>
                  setShagunForm((prev) => ({ ...prev, shagunEnabled: !prev.shagunEnabled }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  shagunForm.shagunEnabled ? "bg-emerald-500" : "bg-zinc-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    shagunForm.shagunEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Section Heading
              </label>
              <input
                type="text"
                value={shagunForm.shagunLabel}
                onChange={(e) =>
                  setShagunForm((prev) => ({ ...prev, shagunLabel: e.target.value }))
                }
                placeholder="Shagun & Blessings"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                UPI ID <span className="text-zinc-500">(auto-generates QR if no image uploaded)</span>
              </label>
              <input
                type="text"
                value={shagunForm.shagunUpiId}
                onChange={(e) =>
                  setShagunForm((prev) => ({ ...prev, shagunUpiId: e.target.value }))
                }
                placeholder="e.g. rahulsharma@okaxis"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                QR Code Image <span className="text-zinc-500">(Upload or paste URL)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={shagunForm.shagunQrUrl}
                  onChange={(e) =>
                    setShagunForm((prev) => ({ ...prev, shagunQrUrl: e.target.value }))
                  }
                  placeholder="https://... or upload QR image"
                  className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleShagunQrUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {shagunForm.shagunQrUrl && (
                <div className="mt-2 flex items-center gap-3 p-2 rounded-lg bg-zinc-950 border border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={shagunForm.shagunQrUrl}
                    alt="QR Preview"
                    className="w-14 h-14 object-contain rounded bg-white p-1"
                  />
                  <button
                    type="button"
                    onClick={() => setShagunForm((prev) => ({ ...prev, shagunQrUrl: "" }))}
                    className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Remove QR
                  </button>
                </div>
              )}
            </div>

            {!shagunForm.shagunQrUrl &&
              !shagunForm.shagunUpiId &&
              (siteDefaultShagun.qrUrl || siteDefaultShagun.upiId) && (
                <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/60 flex items-center gap-3">
                  {siteDefaultShagun.qrUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={siteDefaultShagun.qrUrl}
                      alt="Default QR"
                      className="w-11 h-11 object-contain rounded bg-white p-1 shrink-0"
                    />
                  )}
                  <div className="text-[11px] text-emerald-200 min-w-0">
                    <p className="font-semibold">Global Default Shagun Active</p>
                    <p className="text-emerald-300/80 truncate">
                      {siteDefaultShagun.upiId
                        ? `UPI: ${siteDefaultShagun.upiId}`
                        : "Default QR image will be used"}
                    </p>
                  </div>
                </div>
              )}

            {(shagunForm.shagunQrUrl || shagunForm.shagunUpiId) &&
              (siteDefaultShagun.qrUrl || siteDefaultShagun.upiId) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setShagunForm((prev) => ({
                        ...prev,
                        shagunQrUrl: "",
                        shagunUpiId: "",
                      }))
                    }
                    className="text-[11px] font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    Reset to Global Default
                  </button>
                </div>
              )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShagunModalWedding(null)}
                className="px-4 py-2 rounded-lg border border-zinc-700 text-xs text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveShagunModal}
                disabled={savingShagun}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingShagun && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WeddingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </div>
      }
    >
      <WeddingsContent />
    </Suspense>
  );
}
