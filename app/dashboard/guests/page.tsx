"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Users,
  Send,
  Eye,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  MessageCircle,
  Trash2,
  X,
  Copy,
  Check,
  Upload,
  Download,
} from "lucide-react";
import {
  MESSAGE_TEMPLATES,
  interpolateMessage,
} from "@/lib/messageTemplates";

interface WeddingItem {
  _id: string;
  title?: string;
  brideName?: string;
  groomName?: string;
  slug: string;
  weddingDate?: string;
  venueName?: string;
}

interface GuestItem {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  inviteCode: string;
  side?: "bride" | "groom";
  category?: string;
  familyGroup?: string;
  expectedMembers?: number;
  notes?: string;
  distributionStatus?:
  | "not_sent"
  | "shared"
  | "sms_sent"
  | "delivered"
  | "viewed"
  | "rsvp_received";
  rsvpStatus?: "pending" | "attending" | "declined";
  attendeeCount?: number;
  invitationSent?: boolean;
  invitationSentAt?: string;
  viewedAt?: string;
  viewCount?: number;
}

const STATUS_BADGE: Record<
  string,
  { label: string; className: string }
> = {
  not_sent: {
    label: "Not Sent",
    className: "bg-stone-100 text-stone-600 border-stone-200",
  },
  shared: {
    label: "Shared",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  sms_sent: {
    label: "SMS Sent",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  delivered: {
    label: "Delivered",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  viewed: {
    label: "Viewed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  rsvp_received: {
    label: "RSVP Received",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

function getAuthHeaders(includeJson = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) headers["Content-Type"] = "application/json";
  if (typeof window !== "undefined") {
    const token =
      localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export default function CardDistributionPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState<string>("");
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [sideFilter, setSideFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Add Guest Modal
  const [addOpen, setAddOpen] = useState(false);
  const [savingGuest, setSavingGuest] = useState(false);
  const [newGuest, setNewGuest] = useState({
    name: "",
    phone: "",
    address: "",
    side: "bride" as "bride" | "groom",
    category: "relative",
    notes: "",
  });

  // Bulk Add Modal
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [bulkAddText, setBulkAddText] = useState("");
  const [bulkAdding, setBulkAdding] = useState(false);

  // CSV Import
  const [importingCsv, setImportingCsv] = useState(false);

  // Bulk WhatsApp Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkTarget, setBulkTarget] = useState<
    "selected" | "all" | "not_sent" | "not_viewed"
  >("not_sent");
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    MESSAGE_TEMPLATES[0].id
  );
  const [messageBody, setMessageBody] = useState(MESSAGE_TEMPLATES[0].body);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/customer/weddings", {
      credentials: "include",
      headers: getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data?.weddings) ? data.weddings : [];
        setWeddings(list);
        if (list.length > 0) {
          setSelectedWeddingId(list[0]._id);
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        toast.error("Failed to load wedding cards");
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!selectedWeddingId) return;
    setLoading(true);
    fetch(`/api/customer/weddings/${selectedWeddingId}/guests`, {
      credentials: "include",
      headers: getAuthHeaders(),
    })
      .then((r) => r.json())
      .then((data) => {
        setGuests(Array.isArray(data?.guests) ? data.guests : []);
      })
      .catch(() => setGuests([]))
      .finally(() => setLoading(false));
  }, [selectedWeddingId]);

  const currentWedding = useMemo(
    () => weddings.find((w) => w._id === selectedWeddingId),
    [weddings, selectedWeddingId]
  );

  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      const status = g.distributionStatus || (g.invitationSent ? "shared" : "not_sent");
      if (sideFilter !== "all" && (g.side || "bride") !== sideFilter) return false;
      if (categoryFilter !== "all" && (g.category || "relative") !== categoryFilter)
        return false;
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          g.name.toLowerCase().includes(q) ||
          (g.phone || "").toLowerCase().includes(q) ||
          (g.familyGroup || "").toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [guests, sideFilter, categoryFilter, statusFilter, search]);

  const stats = useMemo(() => {
    let notSent = 0;
    let shared = 0;
    let viewed = 0;
    let rsvp = 0;
    for (const g of guests) {
      const st = g.distributionStatus || (g.invitationSent ? "shared" : "not_sent");
      if (st === "not_sent") notSent++;
      else if (st === "shared" || st === "sms_sent" || st === "delivered") shared++;
      else if (st === "viewed") viewed++;
      else if (st === "rsvp_received") rsvp++;
    }
    return { total: guests.length, notSent, shared, viewed, rsvp };
  }, [guests]);

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWeddingId || !newGuest.name.trim()) return;
    setSavingGuest(true);
    try {
      const res = await fetch(
        `/api/customer/weddings/${selectedWeddingId}/guests`,
        {
          method: "POST",
          headers: getAuthHeaders(true),
          credentials: "include",
          body: JSON.stringify(newGuest),
        }
      );
      const data = await res.json();
      if (res.ok && data?.success && data.guest) {
        setGuests((prev) => [data.guest, ...prev]);
        setAddOpen(false);
        setNewGuest({
          name: "",
          phone: "",
          address: "",
          side: "bride",
          category: "relative",
          notes: "",
        });
        toast.success("Guest added!");
      } else {
        toast.error(data?.error || "Failed to add guest");
      }
    } catch {
      toast.error("Failed to add guest");
    } finally {
      setSavingGuest(false);
    }
  };

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWeddingId || !bulkAddText.trim()) return;
    setBulkAdding(true);
    try {
      const lines = bulkAddText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const added: GuestItem[] = [];
      for (const line of lines) {
        const [name, phone = "", address = ""] = line
          .split(",")
          .map((s) => s.trim());
        if (!name) continue;
        const res = await fetch(
          `/api/customer/weddings/${selectedWeddingId}/guests`,
          {
            method: "POST",
            headers: getAuthHeaders(true),
            credentials: "include",
            body: JSON.stringify({
              name,
              phone,
              address,
              side: "bride",
              category: "relative",
            }),
          }
        );
        const data = await res.json();
        if (data?.success && data.guest) added.push(data.guest);
      }
      if (added.length > 0) {
        setGuests((prev) => [...added, ...prev]);
        toast.success(`${added.length} guest${added.length > 1 ? "s" : ""} added!`);
        setBulkAddOpen(false);
        setBulkAddText("");
      } else {
        toast.error("Could not add guests. Check format or login session.");
      }
    } catch {
      toast.error("Failed to bulk add guests");
    } finally {
      setBulkAdding(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedWeddingId) return;
    setImportingCsv(true);
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) return;

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const nameIdx = headers.findIndex((h) => h.includes("name"));
      const phoneIdx = headers.findIndex(
        (h) => h.includes("phone") || h.includes("mobile") || h.includes("whatsapp")
      );
      const addrIdx = headers.findIndex((h) => h.includes("address") || h.includes("city"));
      const sideIdx = headers.findIndex((h) => h.includes("side"));
      const catIdx = headers.findIndex((h) => h.includes("category"));
      const notesIdx = headers.findIndex((h) => h.includes("note"));

      const added: GuestItem[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        const name = nameIdx >= 0 ? cols[nameIdx] : cols[0];
        if (!name) continue;
        const payload = {
          name,
          phone: phoneIdx >= 0 ? cols[phoneIdx] || "" : cols[1] || "",
          address: addrIdx >= 0 ? cols[addrIdx] || "" : "",
          side:
            sideIdx >= 0 && cols[sideIdx]?.toLowerCase().includes("groom")
              ? "groom"
              : "bride",
          category: catIdx >= 0 && cols[catIdx] ? cols[catIdx].toLowerCase() : "relative",
          notes: notesIdx >= 0 ? cols[notesIdx] || "" : "",
        };
        const res = await fetch(
          `/api/customer/weddings/${selectedWeddingId}/guests`,
          {
            method: "POST",
            headers: getAuthHeaders(true),
            credentials: "include",
            body: JSON.stringify(payload),
          }
        );
        const data = await res.json();
        if (data?.success && data.guest) added.push(data.guest);
      }
      if (added.length > 0) {
        setGuests((prev) => [...added, ...prev]);
        toast.success(`Imported ${added.length} guest${added.length > 1 ? "s" : ""}!`);
      } else {
        toast.error("No guests imported from CSV");
      }
    } catch {
      toast.error("CSV import failed");
    } finally {
      setImportingCsv(false);
      e.target.value = "";
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ["Name", "Phone", "Address", "Side", "Category", "Status", "Notes"].join(","),
      ...guests.map((g) =>
        [
          `"${(g.name || "").replace(/"/g, '""')}"`,
          `"${(g.phone || "").replace(/"/g, '""')}"`,
          `"${((g as GuestItem & { address?: string }).address || "").replace(/"/g, '""')}"`,
          g.side || "bride",
          g.category || "relative",
          g.distributionStatus || "not_sent",
          `"${(g.notes || "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wedding-guests.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!selectedWeddingId) return;
    try {
      const res = await fetch(
        `/api/customer/weddings/${selectedWeddingId}/guests/${guestId}`,
        { method: "DELETE", credentials: "include", headers: getAuthHeaders() }
      );
      if (res.ok) {
        setGuests((prev) => prev.filter((g) => g._id !== guestId));
        toast.success("Guest removed");
      } else {
        toast.error("Failed to remove guest");
      }
    } catch {
      toast.error("Failed to remove guest");
    }
  };

  const markGuestShared = async (guestId: string) => {
    if (!selectedWeddingId) return;
    await fetch(
      `/api/customer/weddings/${selectedWeddingId}/guests/${guestId}`,
      {
        method: "PATCH",
        headers: getAuthHeaders(true),
        credentials: "include",
        body: JSON.stringify({
          invitationSent: true,
          invitationSentAt: new Date().toISOString(),
          distributionStatus: "shared",
          channel: "whatsapp",
        }),
      }
    ).catch(() => null);

    setGuests((prev) =>
      prev.map((g) =>
        g._id === guestId
          ? {
            ...g,
            invitationSent: true,
            distributionStatus:
              g.distributionStatus === "viewed" ||
                g.distributionStatus === "rsvp_received"
                ? g.distributionStatus
                : "shared",
          }
          : g
      )
    );
  };

  const getInviteLink = (inviteCode: string) => {
    if (typeof window === "undefined" || !currentWedding) return "";
    return `${window.location.origin}/w/${currentWedding.slug}?guest=${inviteCode}`;
  };

  const sendWhatsAppToGuest = (guest: GuestItem, customMsg?: string) => {
    const coupleNames =
      currentWedding?.brideName && currentWedding?.groomName
        ? `${currentWedding.brideName} & ${currentWedding.groomName}`
        : currentWedding?.title || "Bride & Groom";

    const text = interpolateMessage(customMsg || messageBody, {
      guestName: guest.name,
      coupleNames,
      weddingDate: currentWedding?.weddingDate
        ? new Date(currentWedding.weddingDate).toLocaleDateString("en-IN")
        : "Soon",
      venue: currentWedding?.venueName || "Wedding Venue",
      inviteLink: getInviteLink(guest.inviteCode),
    });

    const cleanPhone = (guest.phone || "").replace(/\D/g, "");
    const phoneParam =
      cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = phoneParam
      ? `https://wa.me/${phoneParam}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;

    window.open(url, "_blank", "noopener,noreferrer");
    markGuestShared(guest._id);
  };

  const bulkQueueGuests = useMemo(() => {
    return guests.filter((g) => {
      const st = g.distributionStatus || (g.invitationSent ? "shared" : "not_sent");
      if (bulkTarget === "selected") return selectedIds.has(g._id);
      if (bulkTarget === "not_sent") return st === "not_sent";
      if (bulkTarget === "not_viewed")
        return st !== "viewed" && st !== "rsvp_received";
      return true;
    });
  }, [guests, bulkTarget, selectedIds]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold text-[#2A1715]">
              Card Distribution &amp; Guest List
            </h1>
            <p className="text-sm text-stone-500 mt-0.5">
              Manage your guest list, send bulk WhatsApp invitations, and track
              live card views.
            </p>
          </div>

          {weddings.length > 1 && (
            <select
              value={selectedWeddingId}
              onChange={(e) => setSelectedWeddingId(e.target.value)}
              className="w-full sm:w-auto max-w-xs truncate px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700 shrink-0"
            >
              {weddings.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.title || `${w.brideName || ""} & ${w.groomName || ""}`}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-sm font-bold shadow-2xs transition cursor-pointer">
            <Upload className="w-4 h-4 text-[#720E16]" />
            <span>{importingCsv ? "Importing..." : "Import CSV"}</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              disabled={!selectedWeddingId || importingCsv}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={guests.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-50 text-stone-700 text-sm font-bold shadow-2xs transition cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#720E16]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            disabled={guests.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Bulk WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={() => setBulkAddOpen(true)}
            disabled={!selectedWeddingId}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 disabled:opacity-50 text-stone-700 text-sm font-bold shadow-2xs transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#720E16]" />
            <span>Bulk Add</span>
          </button>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            disabled={!selectedWeddingId}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#720E16] hover:bg-[#50080E] disabled:opacity-50 text-white text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Guest</span>
          </button>
        </div>
      </div>

      {/* No Wedding Card Banner */}
      {!loading && weddings.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-sm text-amber-900">
            <p className="font-bold">No Wedding Card Found</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Guest list aur WhatsApp distribution enable karne ke liye pehle ek wedding card publish ya create karein.
            </p>
          </div>
          <Link
            href="/dashboard/weddings"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white text-xs font-bold shrink-0 transition"
          >
            Go to My Wedding Cards
          </Link>
        </div>
      )}

      {/* 5 Tracking Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Total Guests</span>
            <Users className="w-4 h-4 text-[#720E16]" />
          </div>
          <p className="text-2xl font-black text-stone-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Not Sent</span>
            <Clock className="w-4 h-4 text-stone-400" />
          </div>
          <p className="text-2xl font-black text-stone-700 mt-1">{stats.notSent}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Shared</span>
            <Send className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-black text-amber-700 mt-1">{stats.shared}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Viewed</span>
            <Eye className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-1">{stats.viewed}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>RSVP Received</span>
            <CheckCircle2 className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-purple-700 mt-1">{stats.rsvp}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200/80 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, family group..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#720E16]"
          />
        </div>
        <select
          value={sideFilter}
          onChange={(e) => setSideFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
        >
          <option value="all">All Sides</option>
          <option value="bride">Bride Side</option>
          <option value="groom">Groom Side</option>
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
        >
          <option value="all">All Categories</option>
          <option value="family">Family</option>
          <option value="relative">Rishtedaar</option>
          <option value="friend">Friends</option>
          <option value="neighbour">Neighbours</option>
          <option value="office">Office</option>
          <option value="business">Business</option>
          <option value="society">Society</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="not_sent">Not Sent</option>
          <option value="shared">Shared</option>
          <option value="sms_sent">SMS Sent</option>
          <option value="delivered">Delivered</option>
          <option value="viewed">Viewed</option>
          <option value="rsvp_received">RSVP Received</option>
        </select>
      </div>

      {/* Guest List */}
      <div className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-stone-500">
            Loading guests...
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-500">
            No guests found. Click &ldquo;Add Guest&rdquo; above to add your
            first guest.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF6EE] text-stone-600 text-xs uppercase border-b border-stone-200">
                <tr>
                  <th className="p-3.5 w-10"></th>
                  <th className="p-3.5">Guest</th>
                  <th className="p-3.5">Side &amp; Category</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Views</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredGuests.map((g) => {
                  const st =
                    g.distributionStatus ||
                    (g.invitationSent ? "shared" : "not_sent");
                  const badge = STATUS_BADGE[st] || STATUS_BADGE.not_sent;
                  return (
                    <tr key={g._id} className="hover:bg-stone-50/70">
                      <td className="p-3.5">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(g._id)}
                          onChange={() => toggleSelect(g._id)}
                          className="rounded border-stone-300"
                        />
                      </td>
                      <td className="p-3.5">
                        <p className="font-bold text-stone-900">{g.name}</p>
                        <p className="text-xs text-stone-500">
                          {g.phone || "No phone"}
                          {g.familyGroup ? ` • ${g.familyGroup}` : ""}
                        </p>
                      </td>
                      <td className="p-3.5 capitalize text-xs text-stone-600">
                        <span className="font-semibold">
                          {g.side === "groom" ? "Groom Side" : "Bride Side"}
                        </span>{" "}
                        • {g.category || "relative"}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-stone-600">
                        {g.viewCount ? (
                          <span>
                            {g.viewCount}x{" "}
                            {g.viewedAt
                              ? `(${new Date(g.viewedAt).toLocaleDateString("en-IN")})`
                              : ""}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => sendWhatsAppToGuest(g)}
                            title="Send on WhatsApp"
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const link = getInviteLink(g.inviteCode);
                              if (!link) {
                                toast.error("Invite link unavailable");
                                return;
                              }
                              try {
                                await navigator.clipboard.writeText(link);
                                setCopiedCode(g._id);
                                toast.success("Invite link copied!");
                                setTimeout(() => setCopiedCode(null), 1500);
                              } catch {
                                toast.error("Could not copy link");
                              }
                            }}
                            title="Copy Invite Link"
                            className="p-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 transition cursor-pointer"
                          >
                            {copiedCode === g._id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGuest(g._id)}
                            title="Delete Guest"
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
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

      {/* Add Guest Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleAddGuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">Add Guest</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <input
                required
                type="text"
                placeholder="Guest Name *"
                value={newGuest.name}
                onChange={(e) =>
                  setNewGuest({ ...newGuest, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <input
                type="tel"
                placeholder="WhatsApp Mobile Number"
                value={newGuest.phone}
                onChange={(e) =>
                  setNewGuest({ ...newGuest, phone: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newGuest.side}
                  onChange={(e) =>
                    setNewGuest({
                      ...newGuest,
                      side: e.target.value as "bride" | "groom",
                    })
                  }
                  className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="bride">Bride Side</option>
                  <option value="groom">Groom Side</option>
                </select>
                <select
                  value={newGuest.category}
                  onChange={(e) =>
                    setNewGuest({ ...newGuest, category: e.target.value })
                  }
                  className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="relative">Rishtedaar</option>
                  <option value="family">Family</option>
                  <option value="friend">Friends</option>
                  <option value="neighbour">Neighbours</option>
                  <option value="office">Office</option>
                  <option value="business">Business</option>
                  <option value="society">Society</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Address / City (e.g. Jaipur, Rajasthan)"
                value={newGuest.address}
                onChange={(e) =>
                  setNewGuest({ ...newGuest, address: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <textarea
                rows={2}
                placeholder="Notes (Optional — e.g. Mama ji, VIP)"
                value={newGuest.notes}
                onChange={(e) =>
                  setNewGuest({ ...newGuest, notes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </div>

            <button
              type="submit"
              disabled={savingGuest}
              className="w-full py-2.5 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white font-bold text-sm cursor-pointer"
            >
              {savingGuest ? "Saving..." : "Save Guest"}
            </button>
          </form>
        </div>
      )}

      {/* Bulk Add Modal */}
      {bulkAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setBulkAddOpen(false)}
        >
          <form
            onSubmit={handleBulkAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Bulk Add Guests
              </h3>
              <button
                type="button"
                onClick={() => setBulkAddOpen(false)}
                className="p-1 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-500">
              Enter one guest per line in format:{" "}
              <span className="font-mono font-semibold">
                Name, Phone, Address
              </span>
            </p>
            <textarea
              rows={6}
              required
              placeholder={"Ramesh Sharma, 9876543210, Jaipur\nSuresh Verma, 9811122233, Delhi"}
              value={bulkAddText}
              onChange={(e) => setBulkAddText(e.target.value)}
              className="w-full p-3 rounded-xl border border-stone-200 text-sm font-mono"
            />
            <button
              type="submit"
              disabled={bulkAdding}
              className="w-full py-2.5 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white font-bold text-sm cursor-pointer"
            >
              {bulkAdding ? "Adding Guests..." : "Add All Guests"}
            </button>
          </form>
        </div>
      )}

      {/* Bulk WhatsApp & Custom Message Modal */}
      {bulkOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setBulkOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-2xl p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Bulk WhatsApp &amp; Custom Message Queue
              </h3>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">
                  Target Guests
                </label>
                <select
                  value={bulkTarget}
                  onChange={(e) =>
                    setBulkTarget(
                      e.target.value as
                      | "selected"
                      | "all"
                      | "not_sent"
                      | "not_viewed"
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  <option value="not_sent">Only Not Sent</option>
                  <option value="not_viewed">Only Not Viewed (Reminder)</option>
                  <option value="selected">
                    Selected Guests ({selectedIds.size})
                  </option>
                  <option value="all">All Guests ({guests.length})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">
                  Message Template
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => {
                    const tpl = MESSAGE_TEMPLATES.find(
                      (t) => t.id === e.target.value
                    );
                    setSelectedTemplateId(e.target.value);
                    if (tpl) setMessageBody(tpl.body);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
                >
                  {MESSAGE_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1">
                Message (Variables: {"{guestName}"}, {"{coupleNames}"},{" "}
                {"{weddingDate}"}, {"{venue}"}, {"{inviteLink}"})
              </label>
              <textarea
                rows={4}
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div className="border-t border-stone-200 pt-3">
              <p className="text-xs font-bold text-stone-500 mb-2">
                Queue ({bulkQueueGuests.length} guests) — Click Send to open
                WhatsApp &amp; mark Shared:
              </p>
              <div className="max-h-52 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
                {bulkQueueGuests.map((g) => (
                  <div
                    key={g._id}
                    className="flex items-center justify-between p-2.5 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-stone-900">{g.name}</p>
                      <p className="text-xs text-stone-500">
                        {g.phone || "No phone"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sendWhatsAppToGuest(g, messageBody)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send</span>
                    </button>
                  </div>
                ))}
                {bulkQueueGuests.length === 0 && (
                  <p className="p-4 text-center text-xs text-stone-500">
                    No guests match this filter.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

