"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  Check,
  AlertCircle,
  Code2,
  Eye,
  Upload,
  RotateCcw,
  Camera,
  ImageIcon,
  Sparkles,
  Trash2,
} from "lucide-react";

interface TemplateDetails {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail?: string;
  category?: string;
  format?: "website" | "video" | "pdf";
  price?: number;
  isDefault?: boolean;
  status: "draft" | "published" | "unpublished" | "archived";
  backupZipPath?: string;
  affectedWeddingsCount?: number;
}

export default function EditTemplateDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [template, setTemplate] = useState<TemplateDetails | null>(null);
  const [categories, setCategories] = useState<{ name: string; slug: string }[]>([
    { name: "Wedding", slug: "wedding" },
    { name: "Engagement", slug: "engagement" },
    { name: "Birthday", slug: "birthday" },
    { name: "Anniversary", slug: "anniversary" },
    { name: "House Warming", slug: "housewarming" },
    { name: "Reception", slug: "reception" },
  ]);

  // Form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("wedding");
  const [format, setFormat] = useState<"website" | "video" | "pdf">("website");
  const [price, setPrice] = useState<string>("999");
  const [isDefault, setIsDefault] = useState(false);

  // Action states
  const [saving, setSaving] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploadingZip, setUploadingZip] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: "success" | "error" } | null>(
    null
  );

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const token = localStorage.getItem("shaadi_super_admin_token");
        const headers: Record<string, string> = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        const [resTemplate, resCats] = await Promise.all([
          fetch(`/api/admin/templates/${id}`, { headers, credentials: "include" }),
          fetch("/api/public/categories"),
        ]);

        if (resCats.ok) {
          const catData = await resCats.json();
          if (catData.success && Array.isArray(catData.categories) && catData.categories.length > 0) {
            setCategories(catData.categories);
          }
        }

        const data = await resTemplate.json();
        if (!resTemplate.ok || !data.success || !data.template) {
          setFeedback({ text: data.error || "Template not found", type: "error" });
          return;
        }

        const t: TemplateDetails = data.template;
        setTemplate(t);
        setName(t.name || "");
        setDescription(t.description || "");
        setCategory(t.category || "wedding");
        setFormat(t.format || "website");
        setPrice(
          String(
            t.price ?? (t.format === "video" ? 499 : t.format === "pdf" ? 399 : 999)
          )
        );
        setIsDefault(Boolean(t.isDefault));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load template";
        setFeedback({ text: msg, type: "error" });
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem("shaadi_super_admin_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/templates/${template._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          name,
          description,
          category,
          format,
          price: Number(price) || 0,
          isDefault,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update template details");
      }
      setTemplate((prev) => (prev ? { ...prev, ...data.template } : prev));
      setFeedback({ text: "Template details updated successfully!", type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Update failed";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToggle = async () => {
    if (!template) return;
    setTogglingPublish(true);
    setFeedback(null);
    try {
      const action = template.status === "published" ? "unpublish" : "publish";
      const res = await fetch(`/api/admin/templates/${template._id}/${action}`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || `Failed to ${action}`);
      const nextStatus = action === "publish" ? "published" : "unpublished";
      setTemplate((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      setFeedback({ text: data.message || `Template ${nextStatus}!`, type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update status";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setTogglingPublish(false);
    }
  };

  const handleThumbnailUpload = async (file: File) => {
    if (!template) return;
    setUploadingThumb(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`/api/admin/templates/${template._id}/thumbnail`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Thumbnail upload failed");
      setTemplate((prev) => (prev ? { ...prev, thumbnail: data.thumbnail } : prev));
      setFeedback({ text: "Thumbnail updated successfully!", type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Thumbnail upload failed";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleZipUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template || !zipFile) return;
    setUploadingZip(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("zipFile", zipFile);
      const res = await fetch(`/api/admin/templates/${template._id}/upload`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "ZIP upload failed");
      setZipFile(null);
      setFeedback({ text: data.message || "ZIP package updated!", type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "ZIP upload failed";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setUploadingZip(false);
    }
  };

  const handleRollback = async () => {
    if (!template || !confirm("Rollback to the previous backup ZIP package?")) return;
    setRollingBack(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/templates/${template._id}/restore-backup`, {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Rollback failed");
      setFeedback({ text: data.message || "Rolled back to previous package!", type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Rollback failed";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setRollingBack(false);
    }
  };

  const handleDelete = async () => {
    if (!template) return;
    if (!confirm(`Delete template "${template.name}" permanently?`)) return;
    try {
      const res = await fetch(`/api/admin/templates/${template._id}?force=true`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Delete failed");
      router.push("/admin/templates");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Delete failed";
      setFeedback({ text: msg, type: "error" });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p className="text-sm text-rose-400">{feedback?.text || "Template not found."}</p>
        <Link
          href="/admin/templates"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Templates</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/templates"
            className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition"
            title="Back to Templates"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-base font-bold text-white">Edit Template Details</h2>
            <p className="text-xs text-zinc-400">/{template.slug}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/preview/${encodeURIComponent(template.slug)}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            <span>Preview</span>
          </Link>

          <Link
            href={`/admin/templates/${template._id}/editor`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold transition"
          >
            <Code2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Code Editor</span>
          </Link>

          <button
            type="button"
            onClick={handlePublishToggle}
            disabled={togglingPublish}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
              template.status === "published"
                ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700"
                : "bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/40"
            }`}
          >
            {togglingPublish && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{template.status === "published" ? "Unpublish" : "Publish"}</span>
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="p-1.5 rounded-lg bg-zinc-900 hover:bg-rose-950/50 text-zinc-500 hover:text-rose-400 border border-zinc-800 hover:border-rose-900/50 transition cursor-pointer"
            title="Delete Template"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === "success"
              ? "bg-emerald-950/60 border-emerald-700/60 text-emerald-300"
              : "bg-rose-950/60 border-rose-700/60 text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Details Form */}
      <form
        onSubmit={handleSaveDetails}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 text-xs"
      >
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Basic Information, Category &amp; Format
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-zinc-300 mb-1">
              Template Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">Price (₹)</label>
            <input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
              {!categories.some((c) => c.slug === category) && category && (
                <option value={category}>{category}</option>
              )}
            </select>
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as "website" | "video" | "pdf")}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            >
              <option value="website">Website (Interactive Web Card)</option>
              <option value="video">Video Invitation</option>
              <option value="pdf">PDF Card</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-medium text-zinc-300 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950 border border-amber-500/30 cursor-pointer">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="mt-0.5 rounded bg-zinc-900 border-zinc-700 text-amber-500"
          />
          <div>
            <span className="font-semibold text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Set as Default Hero Demo Theme</span>
            </span>
            <span className="block text-[11px] text-zinc-400 mt-0.5">
              Frontend hero section me &ldquo;Watch Demo&rdquo; is template ka preview dikhayega.
            </span>
          </div>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving..." : "Save Details"}</span>
          </button>
        </div>
      </form>

      {/* Thumbnail & ZIP Package */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Featured Image / Thumbnail
          </h3>
          <div className="flex items-center gap-3">
            {template.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={template.thumbnail}
                alt={template.name}
                className="w-16 h-20 rounded-lg object-cover border border-zinc-700 shrink-0"
              />
            ) : (
              <div className="w-16 h-20 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                <ImageIcon className="w-5 h-5 text-zinc-600" />
              </div>
            )}
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium border border-zinc-700 cursor-pointer transition">
              {uploadingThumb ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : (
                <Camera className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>
                {uploadingThumb
                  ? "Uploading..."
                  : template.thumbnail
                  ? "Replace Image"
                  : "Upload Image"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingThumb}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleThumbnailUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <form
          onSubmit={handleZipUpload}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3"
        >
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Update ZIP Package
          </h3>
          <input
            type="file"
            accept=".zip"
            onChange={(e) => setZipFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700 cursor-pointer"
          />
          <div className="flex items-center justify-between gap-2 pt-1">
            {template.backupZipPath ? (
              <button
                type="button"
                onClick={handleRollback}
                disabled={rollingBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-amber-400 font-medium border border-amber-500/20 cursor-pointer"
              >
                {rollingBack ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RotateCcw className="w-3 h-3" />
                )}
                <span>Rollback</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              disabled={!zipFile || uploadingZip}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-bold cursor-pointer"
            >
              {uploadingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingZip ? "Uploading..." : "Upload ZIP"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
