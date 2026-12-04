"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  FileText,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Trash2,
  IndianRupee,
  Gift,
  Pencil,
  CheckCircle2,
} from "lucide-react";

type ShagunType = "cash" | "upi" | "gift" | "both";
type ShagunFilter = "all" | "received" | "pending";

interface ClientItem {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  shagunAmount?: number;
  shagunType?: ShagunType;
  shagunNote?: string;
  shagunReceivedAt?: string;
  status: string;
  createdAt: string;
}

interface ShagunSummary {
  totalAmount: number;
  totalFamilies: number;
  contributorsCount: number;
}

const SHAGUN_TYPE_LABELS: Record<ShagunType, string> = {
  cash: "Cash",
  upi: "UPI",
  gift: "Gift",
  both: "Cash + Gift",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [shagunSummary, setShagunSummary] = useState<ShagunSummary>({
    totalAmount: 0,
    totalFamilies: 0,
    contributorsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [shagunFilter, setShagunFilter] = useState<ShagunFilter>("all");
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Family + Shagun Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [shagunAmount, setShagunAmount] = useState("");
  const [shagunType, setShagunType] = useState<ShagunType>("cash");
  const [shagunNote, setShagunNote] = useState("");

  const loadClients = async (targetPage = page, targetFilter = shagunFilter) => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/customer/clients?search=${encodeURIComponent(search)}&shagunFilter=${encodeURIComponent(
          targetFilter
        )}&page=${targetPage}&limit=10`
      );
      const data = await res.json();
      if (data.success) {
        setClients(data.clients || []);
        if (data.shagunSummary) {
          setShagunSummary(data.shagunSummary);
        }
        if (data.pagination) {
          setPage(data.pagination.page);
          setTotalPages(data.pagination.totalPages);
          setTotalRecords(data.pagination.total);
        }
      }
    } catch (err) {
      console.error("Failed to load clients", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      loadClients(1, shagunFilter);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, shagunFilter]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadClients(newPage, shagunFilter);
    }
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  const resetForm = () => {
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setNotes("");
    setShagunAmount("");
    setShagunType("cash");
    setShagunNote("");
    setFieldErrors({});
    setError("");
    setEditingClient(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (client: ClientItem) => {
    setEditingClient(client);
    setName(client.name || "");
    setEmail(client.email || "");
    setPhone((client.phone || "").replace(/\D/g, "").slice(0, 10));
    setAddress(client.address || "");
    setNotes(client.notes || "");
    setShagunAmount(client.shagunAmount ? String(client.shagunAmount) : "");
    setShagunType(client.shagunType || "cash");
    setShagunNote(client.shagunNote || "");
    setFieldErrors({});
    setError("");
    setShowModal(true);
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    const digitsPhone = phone.replace(/\D/g, "");
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextErrors.name = "Family name is required.";
    } else if (trimmedName.length < 3) {
      nextErrors.name = "Family name must be at least 3 characters.";
    }

    if (phone.trim() && digitsPhone.length !== 10) {
      nextErrors.phone = "Please enter a valid 10-digit mobile number.";
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (shagunAmount.trim()) {
      const amt = Number(shagunAmount);
      if (Number.isNaN(amt) || amt < 0) {
        nextErrors.shagunAmount = "Please enter a valid Shagun amount.";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.querySelector<HTMLElement>(`[data-family-field="${firstKey}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
      return false;
    }

    setFieldErrors({});
    return true;
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.replace(/\D/g, ""),
        address: address.trim(),
        notes: notes.trim(),
        shagunAmount: shagunAmount.trim() ? Number(shagunAmount) : 0,
        shagunType,
        shagunNote: shagunNote.trim(),
      };

      const url = editingClient
        ? `/api/customer/clients/${editingClient._id}`
        : "/api/customer/clients";
      const method = editingClient ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save family");
      }

      setShowModal(false);
      resetForm();
      loadClients(editingClient ? page : 1, shagunFilter);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving family";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveClient = async (id: string) => {
    if (!confirm("Are you sure you want to archive this family?")) return;

    try {
      const res = await fetch(`/api/customer/clients/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadClients(page, shagunFilter);
      }
    } catch (err) {
      console.error("Archive error", err);
    }
  };

  const handleDeleteClient = async (id: string, familyName: string) => {
    if (!confirm(`Permanently delete "${familyName}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/customer/clients/${id}?permanent=true`, { method: "DELETE" });
      if (res.ok) {
        loadClients(page, shagunFilter);
      }
    } catch (err) {
      console.error("Delete error", err);
    }
  };

  const handleExportCsv = () => {
    if (clients.length === 0) return;
    const escapeCsv = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;
    const headers = [
      "Family Name",
      "Phone",
      "Email",
      "Address",
      "Shagun Amount (INR)",
      "Shagun Type",
      "Shagun / Gift Note",
      "Notes",
      "Status",
      "Created At",
    ];
    const rows = clients.map((c) => [
      escapeCsv(c.name),
      escapeCsv(c.phone || ""),
      escapeCsv(c.email || ""),
      escapeCsv(c.address || ""),
      escapeCsv(String(c.shagunAmount || 0)),
      escapeCsv(c.shagunType ? SHAGUN_TYPE_LABELS[c.shagunType] : "Cash"),
      escapeCsv(c.shagunNote || ""),
      escapeCsv(c.notes || ""),
      escapeCsv(c.status || "active"),
      escapeCsv(c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : ""),
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `families-shagun-list-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pendingCount = Math.max(
    0,
    shagunSummary.totalFamilies - shagunSummary.contributorsCount
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#6B0D14] tracking-tight">
            Family, Guests &amp; Shagun Hisab
          </h1>
          <div className="hidden sm:block h-[1.5px] w-16 bg-gradient-to-r from-[#D6A64B] to-transparent" />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={clients.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-[#6B0D14] font-semibold text-xs sm:text-sm shadow-xs transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 text-[#D6A64B]" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#EBB95E]" />
            <span>Add Family / Shagun</span>
          </button>
        </div>
      </div>

      {/* Shagun Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#6B0D14] to-[#4A070C] text-[#FFF3DA] rounded-2xl p-4 sm:p-5 border border-[#D6A64B]/40 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#EDD08D] font-semibold">
              Total Shagun Received
            </p>
            <p className="text-2xl font-bold mt-1">
              ₹{shagunSummary.totalAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/10 border border-[#D6A64B]/30 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5 text-[#EDD08D]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EADBCE] shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold">
              Shagun Entries
            </p>
            <p className="text-2xl font-bold text-[#6B0D14] mt-1">
              {shagunSummary.contributorsCount}{" "}
              <span className="text-xs font-medium text-stone-400">
                / {shagunSummary.totalFamilies} families
              </span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EADBCE] shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold">
              Pending / Not Recorded
            </p>
            <p className="text-2xl font-bold text-stone-800 mt-1">
              {pendingCount}{" "}
              <span className="text-xs font-medium text-stone-400">families</span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#FAF4EB] border border-[#EADBCE] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5 text-[#D6A64B]" />
          </div>
        </div>
      </div>

      {/* Search & Shagun Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D6A64B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by family name, phone, or gift note..."
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-[#EADBCE] text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#EADBCE] self-start sm:self-auto">
          {(
            [
              { id: "all", label: "All Families" },
              { id: "received", label: "Shagun Received" },
              { id: "pending", label: "Pending" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setShagunFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                shagunFilter === tab.id
                  ? "bg-[#6B0D14] text-[#FFF3DA] shadow-xs"
                  : "text-stone-600 hover:text-[#6B0D14] hover:bg-[#FAF4EB]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Families Table */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading families...</div>
      ) : clients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] mx-auto flex items-center justify-center">
            <Users className="w-6 h-6 text-[#D6A64B]" />
          </div>
          <p className="text-sm font-semibold text-stone-800">No families found</p>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Click &quot;Add Family / Shagun&quot; to save guest contact details and track Shagun received.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3.5 px-4">Family Name</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Address</th>
                  <th className="py-3.5 px-4">Shagun (₹)</th>
                  <th className="py-3.5 px-4">Notes</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {clients.map((c) => {
                  const amt = c.shagunAmount || 0;
                  const hasShagun = amt > 0 || Boolean(c.shagunNote);
                  return (
                    <tr key={c._id} className="hover:bg-[#FAF4EB]/40 transition">
                      <td className="py-3.5 px-4 font-semibold text-[#6B0D14] whitespace-nowrap">
                        {c.name}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 text-stone-600 min-w-[140px]">
                          {c.phone && (
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                              <Phone className="w-3 h-3 text-[#D6A64B] shrink-0" />
                              {c.phone}
                            </span>
                          )}
                          {c.email && (
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-stone-500">
                              <Mail className="w-3 h-3 text-[#D6A64B] shrink-0" />
                              {c.email}
                            </span>
                          )}
                          {!c.phone && !c.email && <span className="text-stone-400">—</span>}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-stone-600">
                        {c.address ? (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-[#D6A64B] shrink-0" />
                            <span>{c.address}</span>
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {hasShagun ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm text-emerald-700">
                                ₹{amt.toLocaleString("en-IN")}
                              </span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                {SHAGUN_TYPE_LABELS[c.shagunType || "cash"]}
                              </span>
                            </div>
                            {c.shagunNote && (
                              <p className="text-[11px] text-stone-500 italic max-w-[180px] truncate">
                                {c.shagunNote}
                              </p>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B0D14] bg-[#FAF4EB] hover:bg-[#FCECEE] px-2.5 py-1 rounded-full border border-[#EADBCE] transition cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Shagun</span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-stone-500 max-w-xs">
                        {c.notes ? (
                          <span className="inline-flex items-start gap-1.5 italic">
                            <FileText className="w-3 h-3 text-[#D6A64B] shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{c.notes}</span>
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(c)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#6B0D14] hover:bg-[#FAF4EB] px-2.5 py-1 rounded-lg transition cursor-pointer"
                            title="Edit Family & Shagun"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchiveClient(c._id)}
                            className="text-xs font-medium text-stone-500 hover:text-amber-700 px-2 py-1 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                            title="Archive Family"
                          >
                            Archive
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClient(c._id, c.name)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Delete Family Permanently"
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
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-white rounded-xl border border-[#EADBCE] px-4 py-3 flex items-center justify-between text-xs text-stone-500 shadow-xs">
          <span>
            Showing <span className="font-semibold text-stone-800">{startRecord}</span> to{" "}
            <span className="font-semibold text-stone-800">{endRecord}</span> of{" "}
            <span className="font-semibold text-stone-800">{totalRecords}</span> families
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

      {/* Add / Edit Family & Shagun Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-[#EADBCE] space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-[#EADBCE]/70 pb-3">
              <h2 className="text-lg font-semibold text-[#6B0D14]">
                {editingClient ? "Edit Family & Shagun" : "Add New Family & Shagun"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-stone-400 hover:text-stone-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
                {error}
              </div>
            )}

            <form onSubmit={handleSaveClient} noValidate className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left Column: Family & Contact Details */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                      Family Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      data-family-field="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError("name");
                      }}
                      placeholder="e.g. Verma Family / Sharma Family"
                      className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.name
                          ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
                          : "border-[#EADBCE] focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                      }`}
                    />
                    {fieldErrors.name && (
                      <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.name}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        data-family-field="phone"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                          clearFieldError("phone");
                        }}
                        placeholder="e.g. 9826012345"
                        className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.phone
                            ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
                            : "border-[#EADBCE] focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                        }`}
                      />
                      {fieldErrors.phone && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        data-family-field="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError("email");
                        }}
                        placeholder="family@gmail.com"
                        className={`w-full px-3 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.email
                            ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
                            : "border-[#EADBCE] focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                        }`}
                      />
                      {fieldErrors.email && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                      City / Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. Vijay Nagar, Indore"
                      className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                      Internal Notes
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      placeholder="Preferences, relation, details..."
                      className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                    />
                  </div>
                </div>

                {/* Right Column: Shagun Hisab Section */}
                <div className="p-4 rounded-2xl bg-[#FAF4EB]/70 border border-[#EADBCE] flex flex-col justify-between space-y-3">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6B0D14] border-b border-[#EADBCE] pb-2">
                      <IndianRupee className="w-3.5 h-3.5 text-[#D6A64B]" />
                      <span>Shagun / Gift Hisab</span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase mb-1">
                        Shagun Amount (₹)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        data-family-field="shagunAmount"
                        value={shagunAmount}
                        onChange={(e) => {
                          setShagunAmount(e.target.value.replace(/\D/g, ""));
                          clearFieldError("shagunAmount");
                        }}
                        placeholder="e.g. 501, 1100, 2100"
                        className={`w-full px-3 py-2 bg-white border rounded-xl text-sm focus:outline-none focus:ring-2 ${
                          fieldErrors.shagunAmount
                            ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
                            : "border-[#EADBCE] focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                        }`}
                      />
                      {fieldErrors.shagunAmount && (
                        <p className="mt-1 text-xs font-medium text-rose-600">
                          {fieldErrors.shagunAmount}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase mb-1">
                        Mode / Type
                      </label>
                      <select
                        value={shagunType}
                        onChange={(e) => setShagunType(e.target.value as ShagunType)}
                        className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                      >
                        <option value="cash">Cash (Lifafa)</option>
                        <option value="upi">UPI / Online</option>
                        <option value="gift">Gift Only</option>
                        <option value="both">Cash + Gift</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-stone-700 uppercase mb-1">
                        Gift / Shagun Note
                      </label>
                      <textarea
                        rows={3}
                        value={shagunNote}
                        onChange={(e) => setShagunNote(e.target.value)}
                        placeholder="e.g. Silver Coin, Dinner Set, Envelope #14"
                        className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EADBCE]/70">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-stone-600 hover:bg-[#FAF4EB] rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-[#FFF3DA] bg-[#6B0D14] hover:bg-[#5A0A10] border border-[#D6A64B]/50 rounded-full shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingClient ? "Update Details" : "Save Family"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
