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
} from "lucide-react";

interface ClientItem {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  status: string;
  createdAt: string;
}

export default function ClientsPage() {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // New Client Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const loadClients = async (targetPage = page) => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/admin/clients?search=${encodeURIComponent(search)}&page=${targetPage}&limit=10`
      );
      const data = await res.json();
      if (data.success) {
        setClients(data.clients || []);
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
      loadClients(1);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadClients(newPage);
    }
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, address, notes }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create client");
      }

      // Reset and reload
      setName("");
      setEmail("");
      setPhone("");
      setAddress("");
      setNotes("");
      setShowAddModal(false);
      loadClients();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error creating client";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveClient = async (id: string) => {
    if (!confirm("Are you sure you want to archive this family?")) return;

    try {
      const res = await fetch(`/api/admin/clients/${id}`, { method: "DELETE" });
      if (res.ok) {
        loadClients();
      }
    } catch (err) {
      console.error("Archive error", err);
    }
  };

  const handleDeleteClient = async (id: string, familyName: string) => {
    if (!confirm(`Permanently delete "${familyName}"? This cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/admin/clients/${id}?permanent=true`, { method: "DELETE" });
      if (res.ok) {
        loadClients();
      }
    } catch (err) {
      console.error("Delete error", err);
    }
  };

  const handleExportCsv = () => {
    if (clients.length === 0) return;
    const escapeCsv = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;
    const headers = ["Family Name", "Phone", "Email", "Address", "Notes", "Status", "Created At"];
    const rows = clients.map((c) => [
      escapeCsv(c.name),
      escapeCsv(c.phone || ""),
      escapeCsv(c.email || ""),
      escapeCsv(c.address || ""),
      escapeCsv(c.notes || ""),
      escapeCsv(c.status || "active"),
      escapeCsv(c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : ""),
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `families-list-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#6B0D14] tracking-tight">
            Family &amp; Guests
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
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#EBB95E]" />
            <span>Add New Family</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D6A64B]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by family name, email, or phone..."
          className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-[#EADBCE] text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
        />
      </div>

      {/* Families Table */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading families...</div>
      ) : clients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] mx-auto flex items-center justify-center">
            <Users className="w-6 h-6 text-[#D6A64B]" />
          </div>
          <p className="text-sm font-semibold text-stone-800">No families added yet</p>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Click &quot;Add New Family&quot; to save family contact details and organize their wedding projects.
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
                  <th className="py-3.5 px-4">Notes</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {clients.map((c) => (
                  <tr key={c._id} className="hover:bg-[#FAF4EB]/40 transition">
                    <td className="py-3.5 px-4 font-semibold text-[#6B0D14] whitespace-nowrap">
                      {c.name}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1 text-stone-600 min-w-[150px]">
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

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleArchiveClient(c._id)}
                          className="text-xs font-medium text-stone-500 hover:text-amber-700 px-2.5 py-1 rounded-lg hover:bg-amber-50 transition cursor-pointer"
                          title="Archive Family"
                        >
                          Archive
                        </button>
                        <button
                          onClick={() => handleDeleteClient(c._id, c.name)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="Delete Family Permanently"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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

      {/* Add Family Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#EADBCE] space-y-4">
            <div className="flex items-center justify-between border-b border-[#EADBCE]/70 pb-3">
              <h2 className="text-lg font-semibold text-[#6B0D14]">Add New Family</h2>
              <button
                onClick={() => setShowAddModal(false)}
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

            <form onSubmit={handleCreateClient} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                  Family Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Verma Family / Sharma Family"
                  className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98260 00000"
                    className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 uppercase mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="family@gmail.com"
                    className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                  />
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
                  placeholder="Preferences, details..."
                  className="w-full px-3 py-2 border border-[#EADBCE] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EADBCE]/70">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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
                  <span>Save Family</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
