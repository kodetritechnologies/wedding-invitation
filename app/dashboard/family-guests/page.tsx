"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  Send,
  Clock,
  Upload,
} from "lucide-react";

type ShagunType = "cash" | "upi" | "gift" | "both";
type ShagunFilter = "all" | "received" | "pending";
type InviteFilter = "all" | "sent" | "pending";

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
  invitationSent?: boolean;
  invitationSentAt?: string;
  status: string;
  createdAt: string;
}

interface ShagunSummary {
  totalAmount: number;
  totalFamilies: number;
  contributorsCount: number;
  invitedCount?: number;
}

const SHAGUN_TYPE_LABELS: Record<ShagunType, string> = {
  cash: "Cash",
  upi: "UPI",
  gift: "Gift",
  both: "Cash + Gift",
};

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function FamilyGuestsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);
  const initialSearch = searchParams?.get("search") ?? "";
  const initialShagun = (searchParams?.get("shagunFilter") as ShagunFilter) || "all";
  const initialInvite = (searchParams?.get("inviteFilter") as InviteFilter) || "all";

  const [clients, setClients] = useState<ClientItem[]>([]);
  const [shagunSummary, setShagunSummary] = useState<ShagunSummary>({
    totalAmount: 0,
    totalFamilies: 0,
    contributorsCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [shagunFilter, setShagunFilter] = useState<ShagunFilter>(initialShagun);
  const [inviteFilter, setInviteFilter] = useState<InviteFilter>(initialInvite);
  const [primaryWeddingSlug, setPrimaryWeddingSlug] = useState<string | null>(null);
  const [togglingInviteId, setTogglingInviteId] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState<Record<string, string>[]>([]);
  const [importingCsv, setImportingCsv] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const didMountRef = useRef(false);

  // Family + Shagun Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [shagunAmount, setShagunAmount] = useState("");
  const [shagunType, setShagunType] = useState<ShagunType>("cash");
  const [shagunNote, setShagunNote] = useState("");

  const loadClients = async (
    targetPage = page,
    targetFilter = shagunFilter,
    targetInviteFilter = inviteFilter
  ) => {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/customer/clients?search=${encodeURIComponent(search)}&shagunFilter=${encodeURIComponent(
          targetFilter
        )}&inviteFilter=${encodeURIComponent(targetInviteFilter)}&page=${targetPage}&limit=10`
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
    fetch("/api/customer/weddings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.weddings) && data.weddings.length > 0) {
          const published = data.weddings.find((w: { status?: string; slug?: string }) => w.status === "published" && w.slug);
          const firstSlug = published?.slug || data.weddings[0]?.slug;
          if (firstSlug) setPrimaryWeddingSlug(firstSlug);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      loadClients(page, shagunFilter, inviteFilter);
      return;
    }
    const timer = setTimeout(() => {
      setPage(1);
      loadClients(1, shagunFilter, inviteFilter);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, shagunFilter, inviteFilter]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (shagunFilter && shagunFilter !== "all") params.set("shagunFilter", shagunFilter);
    if (inviteFilter && inviteFilter !== "all") params.set("inviteFilter", inviteFilter);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    router.replace(qs ? `/dashboard/family-guests?${qs}` : "/dashboard/family-guests", { scroll: false });
  }, [page, shagunFilter, inviteFilter, search, router]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadClients(newPage, shagunFilter, inviteFilter);
    }
  };

  const handleToggleInviteSent = async (client: ClientItem, forceState?: boolean) => {
    const nextSent = typeof forceState === "boolean" ? forceState : !Boolean(client.invitationSent);
    setTogglingInviteId(client._id);
    try {
      const res = await fetch(`/api/customer/clients/${client._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationSent: nextSent }),
      });
      const data = await res.json();
      if (data.success && data.client) {
        const wasSent = Boolean(client.invitationSent);
        setClients((prev) =>
          prev.map((item) => (item._id === client._id ? { ...item, ...data.client } : item))
        );
        if (wasSent !== nextSent) {
          setShagunSummary((prev) => ({
            ...prev,
            invitedCount: Math.max(0, (prev.invitedCount || 0) + (nextSent ? 1 : -1)),
          }));
        }
      }
    } catch {
      // ignore network error
    } finally {
      setTogglingInviteId(null);
    }
  };

  const handleSendWhatsAppInvite = async (client: ClientItem) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const cardUrl = primaryWeddingSlug ? `${origin}/w/${encodeURIComponent(primaryWeddingSlug)}` : origin;
    const msg = encodeURIComponent(
      `🙏 Namaste ${client.name},\nYou and your family are cordially invited to our wedding! View our digital invitation card here:\n${cardUrl}`
    );
    const digits = (client.phone || "").replace(/\D/g, "");
    const phoneParam = digits.length === 10 ? `91${digits}` : digits.length > 10 ? digits : "";
    const waUrl = phoneParam
      ? `https://wa.me/${phoneParam}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");

    if (!client.invitationSent) {
      await handleToggleInviteSent(client, true);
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
      "Invitation Status",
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
      escapeCsv(c.invitationSent ? "Sent" : "Not Sent"),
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

  const handleDownloadSampleCsv = () => {
    const sampleHeaders = [
      "Family Name",
      "Phone",
      "Email",
      "Address",
      "Shagun Amount",
      "Shagun Type",
      "Shagun Note",
      "Invitation Status",
      "Notes",
    ];
    const sampleData = [
      [
        "Sharma Family",
        "9876543210",
        "sharma@example.com",
        "Vijay Nagar, Indore",
        "2100",
        "Cash",
        "Envelope #1",
        "Not Sent",
        "Mama ji family",
      ],
      [
        "Verma Family",
        "9826012345",
        "verma@example.com",
        "Arera Colony, Bhopal",
        "5100",
        "UPI",
        "Silver Coin",
        "Sent",
        "Close family friend",
      ],
    ];
    const csvLines = [
      sampleHeaders.join(","),
      ...sampleData.map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "family-guests-sample.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleImportFileChange = (file: File | undefined) => {
    setImportError("");
    setImportSuccess("");
    if (!file) return;
    setImportFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const lines = text
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setImportRows([]);
        setImportError("CSV file must have a header row and at least 1 data row.");
        return;
      }

      const rawHeaders = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const mapHeader = (normalized: string): string | null => {
        if (["familyname", "name", "guestname", "fullname"].includes(normalized)) return "name";
        if (["phone", "mobile", "phonenumber", "mobilenumber", "contact"].includes(normalized)) return "phone";
        if (["email", "emailaddress"].includes(normalized)) return "email";
        if (["address", "city", "cityaddress", "location"].includes(normalized)) return "address";
        if (["shagunamount", "shagun", "amount"].includes(normalized)) return "shagunAmount";
        if (["shaguntype", "type", "paymenttype"].includes(normalized)) return "shagunType";
        if (["shagunnote", "shagungiftnote", "giftnote"].includes(normalized)) return "shagunNote";
        if (["invitationstatus", "invitestatus", "invitationsent", "sent"].includes(normalized)) return "invitationSent";
        if (["notes", "note", "internalnotes", "remarks"].includes(normalized)) return "notes";
        return null;
      };

      const mappedKeys = rawHeaders.map(mapHeader);
      if (!mappedKeys.includes("name")) {
        setImportRows([]);
        setImportError('CSV must include a "Family Name" (or "Name") column.');
        return;
      }

      const parsed: Record<string, string>[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        const rowObj: Record<string, string> = {};
        mappedKeys.forEach((key, idx) => {
          if (key && cols[idx] !== undefined) {
            rowObj[key] = cols[idx];
          }
        });
        if (rowObj.name && rowObj.name.trim()) {
          parsed.push(rowObj);
        }
      }

      if (parsed.length === 0) {
        setImportRows([]);
        setImportError("No valid rows with a Family Name were found in this CSV.");
        return;
      }

      setImportRows(parsed);
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async () => {
    if (importRows.length === 0) return;
    setImportingCsv(true);
    setImportError("");
    setImportSuccess("");
    try {
      const res = await fetch("/api/customer/clients/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importRows }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setImportError(data.error || "Failed to import CSV.");
        return;
      }
      setImportSuccess(
        `Successfully imported ${data.importedCount} ${
          data.importedCount === 1 ? "family" : "families"
        }!`
      );
      setImportRows([]);
      setImportFileName("");
      await loadClients(1, shagunFilter, inviteFilter);
      setTimeout(() => {
        setShowImportModal(false);
        setImportSuccess("");
      }, 1200);
    } catch {
      setImportError("Network error while importing CSV.");
    } finally {
      setImportingCsv(false);
    }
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
            onClick={() => {
              setImportError("");
              setImportSuccess("");
              setImportRows([]);
              setImportFileName("");
              setShowImportModal(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-[#6B0D14] font-semibold text-xs sm:text-sm shadow-xs transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#D6A64B]" />
            <span>Import CSV</span>
          </button>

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

      {/* Shagun & Invite Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#EADBCE] shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold">
              Invitations Sent
            </p>
            <p className="text-2xl font-bold text-[#6B0D14] mt-1">
              {shagunSummary.invitedCount || 0}{" "}
              <span className="text-xs font-medium text-stone-400">
                / {shagunSummary.totalFamilies} families
              </span>
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <Send className="w-5 h-5 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#EADBCE]">
            {(
              [
                { id: "all", label: "All Invites" },
                { id: "sent", label: "Invite Sent" },
                { id: "pending", label: "Not Sent" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInviteFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  inviteFilter === tab.id
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-stone-600 hover:text-emerald-700 hover:bg-emerald-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#EADBCE]">
            {(
              [
                { id: "all", label: "All Shagun" },
                { id: "received", label: "Shagun Received" },
                { id: "pending", label: "Pending" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShagunFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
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
                  <th className="py-3.5 px-4">Invitation</th>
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
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={togglingInviteId === c._id}
                            onClick={() => handleToggleInviteSent(c)}
                            title={
                              c.invitationSent
                                ? "Click to mark as Not Sent"
                                : "Click to mark as Invitation Sent"
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 ${
                              c.invitationSent
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                            }`}
                          >
                            {c.invitationSent ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Sent</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" />
                                <span>Not Sent</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendWhatsAppInvite(c)}
                            title="Send Invitation on WhatsApp & Mark Sent"
                            className="w-7 h-7 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white inline-flex items-center justify-center transition cursor-pointer shrink-0 shadow-2xs"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="currentColor"
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            >
                              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.31.38-.44.51-.14.14-.3.3-.13.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
                            </svg>
                          </button>
                        </div>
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

      {/* Import CSV Modal with Sample Format */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl border border-[#EADBCE] shadow-2xl overflow-hidden my-auto">
            <div className="p-5 bg-gradient-to-r from-[#5A0A10] to-[#6B0D14] text-[#FFF8EA] flex justify-between items-center border-b border-[#D6A64B]/30">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-[#EBB95E] font-semibold">
                  Bulk Upload
                </p>
                <h2 className="font-bold text-base sm:text-lg">
                  Import Families &amp; Guests from CSV
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 hover:bg-white/10 rounded-full text-[#FFF3DA] cursor-pointer"
                aria-label="Close import modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Sample Format Box */}
              <div className="rounded-2xl bg-[#FAF4EB]/80 border border-[#EADBCE] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#6B0D14]">
                      Required CSV Sample Format
                    </h3>
                    <p className="text-[11px] text-stone-600 mt-0.5">
                      Sirf <strong>Family Name</strong> required hai; baaki columns optional hain.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#D6A64B]/60 hover:bg-[#FFF8EA] text-[#6B0D14] text-xs font-semibold shadow-2xs transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D6A64B]" />
                    <span>Download Sample CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#EADBCE] bg-white">
                  <table className="w-full text-left border-collapse text-[11px] whitespace-nowrap">
                    <thead>
                      <tr className="bg-[#FAF4EB] text-[#6B0D14] font-semibold border-b border-[#EADBCE]">
                        <th className="py-2 px-2.5">Family Name *</th>
                        <th className="py-2 px-2.5">Phone</th>
                        <th className="py-2 px-2.5">Email</th>
                        <th className="py-2 px-2.5">Address</th>
                        <th className="py-2 px-2.5">Shagun Amount</th>
                        <th className="py-2 px-2.5">Shagun Type</th>
                        <th className="py-2 px-2.5">Invitation Status</th>
                        <th className="py-2 px-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="text-stone-600">
                      <tr className="border-b border-[#EADBCE]/50">
                        <td className="py-1.5 px-2.5 font-medium text-stone-800">Sharma Family</td>
                        <td className="py-1.5 px-2.5">9876543210</td>
                        <td className="py-1.5 px-2.5">sharma@example.com</td>
                        <td className="py-1.5 px-2.5">Indore</td>
                        <td className="py-1.5 px-2.5">2100</td>
                        <td className="py-1.5 px-2.5">Cash / UPI / Gift</td>
                        <td className="py-1.5 px-2.5">Sent / Not Sent</td>
                        <td className="py-1.5 px-2.5">Mama ji</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* File Upload */}
              <div>
                <label className="block border-2 border-dashed border-[#D6A64B]/60 hover:border-[#6B0D14] rounded-2xl p-6 text-center bg-white hover:bg-[#FAF4EB]/40 transition cursor-pointer">
                  <Upload className="w-7 h-7 text-[#6B0D14] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#6B0D14]">
                    {importFileName ? importFileName : "Click to choose your .csv file"}
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Supports UTF-8 CSV files up to 500 families at once
                  </p>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => handleImportFileChange(e.target.files?.[0])}
                  />
                </label>
              </div>

              {importRows.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
                  <span>✓ {importRows.length} valid families ready to import</span>
                  <span className="text-[11px] font-normal text-emerald-700">
                    Click &quot;Import Families&quot; below
                  </span>
                </div>
              )}

              {importError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {importError}
                </div>
              )}

              {importSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                  🎉 {importSuccess}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EADBCE]/70">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  className="px-4 py-2 text-xs sm:text-sm font-medium text-stone-600 hover:bg-[#FAF4EB] rounded-full cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={importRows.length === 0 || importingCsv}
                  onClick={handleImportSubmit}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold text-[#FFF3DA] bg-[#6B0D14] hover:bg-[#5A0A10] border border-[#D6A64B]/50 rounded-full shadow-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importingCsv && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Import Families ({importRows.length})</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ClientsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-stone-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <FamilyGuestsContent />
    </Suspense>
  );
}
