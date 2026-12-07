"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Image as ImageIcon, Plus, Trash2, Eye, EyeOff, X } from "lucide-react";

interface WeddingItem {
  _id: string;
  title?: string;
  brideName?: string;
  groomName?: string;
}

interface GalleryPhoto {
  _id: string;
  url: string;
  category: "couple" | "engagement" | "pre-wedding" | "family" | "moments";
  caption?: string;
  showOnInvite: boolean;
}

const CATEGORIES = [
  { id: "all", label: "All Photos" },
  { id: "couple", label: "Couple" },
  { id: "engagement", label: "Engagement" },
  { id: "pre-wedding", label: "Pre-Wedding" },
  { id: "family", label: "Family" },
  { id: "moments", label: "Moments" },
];

export default function WeddingGalleryPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState("");
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");

  // Add Photo Modal
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newPhoto, setNewPhoto] = useState({
    url: "",
    category: "couple" as GalleryPhoto["category"],
    caption: "",
    showOnInvite: true,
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
    fetch(`/api/customer/weddings/${selectedWeddingId}/gallery`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setPhotos(Array.isArray(data?.gallery) ? data.gallery : []);
      })
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false));
  }, [selectedWeddingId]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === "all") return photos;
    return photos.filter((p) => p.category === activeCategory);
  }, [photos, activeCategory]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setNewPhoto((prev) => ({ ...prev, url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWeddingId || !newPhoto.url.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/customer/weddings/${selectedWeddingId}/gallery`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(newPhoto),
        }
      );
      const data = await res.json();
      if (data?.success && Array.isArray(data.gallery)) {
        setPhotos(data.gallery);
        setAddOpen(false);
        setNewPhoto({
          url: "",
          category: "couple",
          caption: "",
          showOnInvite: true,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleInvite = async (photo: GalleryPhoto) => {
    if (!selectedWeddingId) return;
    const res = await fetch(
      `/api/customer/weddings/${selectedWeddingId}/gallery`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          photoId: photo._id,
          showOnInvite: !photo.showOnInvite,
        }),
      }
    );
    const data = await res.json();
    if (data?.success && Array.isArray(data.gallery)) {
      setPhotos(data.gallery);
    }
  };

  const handleDelete = async (photoId: string) => {
    if (!selectedWeddingId) return;
    const res = await fetch(
      `/api/customer/weddings/${selectedWeddingId}/gallery?photoId=${encodeURIComponent(
        photoId
      )}`,
      { method: "DELETE", credentials: "include" }
    );
    const data = await res.json();
    if (data?.success && Array.isArray(data.gallery)) {
      setPhotos(data.gallery);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2A1715]">
            Wedding Gallery
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage Couple, Engagement, Pre-Wedding, and Family photos and choose
            which ones appear on your live wedding card.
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
            <span>Add Photo</span>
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

      {/* Gallery Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-stone-500 border border-stone-200/80">
          Loading gallery...
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200/80">
          <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-stone-700">
            No photos yet.
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Click &ldquo;Add Photo&rdquo; above to upload photos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredPhotos.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-2xs flex flex-col"
            >
              <div className="relative aspect-[4/5] bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.url}
                  alt={p.caption || p.category}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold capitalize">
                  {p.category}
                </span>
              </div>

              <div className="p-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleInvite(p)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                    p.showOnInvite
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-stone-100 text-stone-600 border border-stone-200"
                  }`}
                >
                  {p.showOnInvite ? (
                    <>
                      <Eye className="w-3 h-3" />
                      <span>On Card</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(p._id)}
                  aria-label="Delete photo"
                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Photo Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setAddOpen(false)}
        >
          <form
            onSubmit={handleAddPhoto}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Add Gallery Photo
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
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">
                  Upload Image File
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="w-full text-xs text-stone-600"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Or paste Image URL *"
                value={newPhoto.url}
                onChange={(e) =>
                  setNewPhoto({ ...newPhoto, url: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <select
                value={newPhoto.category}
                onChange={(e) =>
                  setNewPhoto({
                    ...newPhoto,
                    category: e.target.value as GalleryPhoto["category"],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
              >
                <option value="couple">Couple</option>
                <option value="engagement">Engagement</option>
                <option value="pre-wedding">Pre-Wedding</option>
                <option value="family">Family</option>
                <option value="moments">Moments</option>
              </select>
              <input
                type="text"
                placeholder="Caption (Optional)"
                value={newPhoto.caption}
                onChange={(e) =>
                  setNewPhoto({ ...newPhoto, caption: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-200"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPhoto.showOnInvite}
                  onChange={(e) =>
                    setNewPhoto({ ...newPhoto, showOnInvite: e.target.checked })
                  }
                  className="rounded border-stone-300"
                />
                <span>Show on Live Wedding Card</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white font-bold text-sm cursor-pointer"
            >
              {saving ? "Uploading..." : "Save Photo"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

