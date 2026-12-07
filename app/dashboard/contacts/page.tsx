"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Phone,
  MessageCircle,
  Plus,
  Trash2,
  X,
  Contact,
} from "lucide-react";

interface WeddingItem {
  _id: string;
  title?: string;
  brideName?: string;
  groomName?: string;
}

interface VendorContact {
  _id: string;
  name: string;
  phone: string;
  category:
    | "caterer"
    | "photographer"
    | "decorator"
    | "dj"
    | "pandit"
    | "family";
  notes?: string;
}

const CATEGORIES = [
  { id: "all", label: "All Contacts" },
  { id: "caterer", label: "Caterer / Halwai" },
  { id: "photographer", label: "Photographer" },
  { id: "decorator", label: "Decorator" },
  { id: "dj", label: "DJ / Band" },
  { id: "pandit", label: "Pandit Ji" },
  { id: "family", label: "Family Contacts" },
];

export default function ImportantContactsPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState("");
  const [contacts, setContacts] = useState<VendorContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newContact, setNewContact] = useState({
    name: "",
    phone: "",
    category: "caterer" as VendorContact["category"],
    notes: "",
  });

  useEffect(() => {
    fetch("/api/customer/weddings", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data?.weddings) ? data.weddings : [];
        setWeddings(list);
        if (list.length > 0) setSelectedWeddingId(list[0]._id);
        else setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedWeddingId) return;
    setLoading(true);
    fetch(`/api/customer/weddings/${selectedWeddingId}/contacts`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setContacts(Array.isArray(data?.contacts) ? data.contacts : []);
      })
      .catch(() => setContacts([]))
      .finally(() => setLoading(false));
  }, [selectedWeddingId]);

  const filteredContacts = useMemo(() => {
    if (activeCategory === "all") return contacts;
    return contacts.filter((c) => c.category === activeCategory);
  }, [contacts, activeCategory]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWeddingId || !newContact.name.trim() || !newContact.phone.trim())
      return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/customer/weddings/${selectedWeddingId}/contacts`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(newContact),
        }
      );
      const data = await res.json();
      if (data?.success && Array.isArray(data.contacts)) {
        setContacts(data.contacts);
        setAddOpen(false);
        setNewContact({
          name: "",
          phone: "",
          category: "caterer",
          notes: "",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contactId: string) => {
    if (!selectedWeddingId) return;
    const res = await fetch(
      `/api/customer/weddings/${selectedWeddingId}/contacts?contactId=${encodeURIComponent(
        contactId
      )}`,
      { method: "DELETE", credentials: "include" }
    );
    const data = await res.json();
    if (data?.success && Array.isArray(data.contacts)) {
      setContacts(data.contacts);
    }
  };

  const getWhatsAppUrl = (phone: string) => {
    const clean = phone.replace(/\D/g, "");
    const num = clean.length === 10 ? `91${clean}` : clean;
    return `https://wa.me/${num}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2A1715]">
            Important Contacts
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Save and manage key wedding vendors and family contacts in one
            place.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {weddings.length > 1 && (
            <select
              value={selectedWeddingId}
              onChange={(e) => setSelectedWeddingId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-semibold text-stone-700"
            >
              {weddings.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.title || `${w.brideName || ""} & ${w.groomName || ""}`}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            disabled={!selectedWeddingId}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#720E16] hover:bg-[#50080E] disabled:opacity-50 text-white text-sm font-bold shadow-xs transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Contact</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveCategory(c.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              activeCategory === c.id
                ? "bg-[#720E16] text-white"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Contacts Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-stone-500 border border-stone-200/80">
          Loading contacts...
        </div>
      ) : filteredContacts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200/80">
          <Contact className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-stone-700">
            No contacts saved yet.
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Click &ldquo;Add Contact&rdquo; above to save vendor or family
            numbers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredContacts.map((c) => (
            <div
              key={c._id}
              className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-2xs flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF6EE] text-[#720E16] text-[11px] font-bold capitalize border border-[#D6A64B]/30">
                    {c.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(c._id)}
                    aria-label="Delete contact"
                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <h3 className="text-base font-bold text-stone-900 mt-2">
                  {c.name}
                </h3>
                <p className="text-sm font-semibold text-stone-600 mt-0.5">
                  {c.phone}
                </p>
                {c.notes && (
                  <p className="text-xs text-stone-500 mt-1.5">{c.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                <a
                  href={`tel:${c.phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold transition"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <a
                  href={getWhatsAppUrl(c.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Contact Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleAddContact}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Add Important Contact
              </h3>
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
                type="text"
                required
                placeholder="Contact Name *"
                value={newContact.name}
                onChange={(e) =>
                  setNewContact({ ...newContact, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number *"
                value={newContact.phone}
                onChange={(e) =>
                  setNewContact({ ...newContact, phone: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <select
                value={newContact.category}
                onChange={(e) =>
                  setNewContact({
                    ...newContact,
                    category: e.target.value as VendorContact["category"],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="caterer">Caterer / Halwai</option>
                <option value="photographer">Photographer</option>
                <option value="decorator">Decorator</option>
                <option value="dj">DJ / Band</option>
                <option value="pandit">Pandit Ji</option>
                <option value="family">Family Contact</option>
              </select>
              <textarea
                rows={2}
                placeholder="Notes (Optional)"
                value={newContact.notes}
                onChange={(e) =>
                  setNewContact({ ...newContact, notes: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white font-bold text-sm cursor-pointer"
            >
              {saving ? "Saving..." : "Save Contact"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

