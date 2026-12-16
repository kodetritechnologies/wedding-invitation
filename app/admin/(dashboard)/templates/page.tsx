"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutTemplate,
  Upload,
  Plus,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Eye,
  Trash2,
  Loader2,
  ExternalLink,
  X,
  FileCode,
  Code2,
  Sparkles,
  ImageIcon,
  Camera,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { HiOutlineGlobeAlt, HiOutlinePlay, HiOutlineDocumentText } from "react-icons/hi2";
import { notify } from "@/lib/toast";

interface CustomerField {
  key: string;
  label: string;
  type: string;
  required?: boolean;
}

interface DesignSetting {
  key: string;
  label: string;
  type: string;
  default?: any;
}

interface TemplateItem {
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
  manifest: {
    name: string;
    description?: string;
    entry: string;
    version?: string;
    customerFields: CustomerField[];
    designSettings: DesignSetting[];
  };
  designSettings: Record<string, any>;
  backupZipPath?: string;
  affectedWeddingsCount?: number;
  createdAt: string;
}

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function AdminTemplatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);
  const initialSearch = searchParams?.get("search") ?? "";
  const initialStatus = searchParams?.get("status") ?? "all";
  const initialCategory = searchParams?.get("category") ?? "all";

  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const limit = 10;
  const didMountRef = useRef(false);
  const [categoriesList, setCategoriesList] = useState<{ _id?: string; name: string; slug: string }[]>([
    { name: "Wedding", slug: "wedding" },
    { name: "Engagement", slug: "engagement" },
    { name: "Birthday", slug: "birthday" },
    { name: "Anniversary", slug: "anniversary" },
    { name: "House Warming", slug: "housewarming" },
    { name: "Reception", slug: "reception" },
  ]);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateSlug, setNewTemplateSlug] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [newTemplateDesc, setNewTemplateDesc] = useState("");
  const [newTemplateCategory, setNewTemplateCategory] = useState("wedding");
  const [newTemplateCustomCat, setNewTemplateCustomCat] = useState("");
  const [newTemplateFormat, setNewTemplateFormat] = useState<"website" | "video" | "pdf">("website");
  const [newTemplatePrice, setNewTemplatePrice] = useState<number | string>(999);
  const [newTemplateIsDefault, setNewTemplateIsDefault] = useState(false);
  const [newThumbnailFile, setNewThumbnailFile] = useState<File | null>(null);
  const [newThumbnailPreview, setNewThumbnailPreview] = useState<string | null>(null);
  const [uploadingThumbnailId, setUploadingThumbnailId] = useState<string | null>(null);
  const createThumbnailRef = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);

  // Upload ZIP modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateItem | null>(null);
  const [uploadFormat, setUploadFormat] = useState<"website" | "video" | "pdf">("website");
  const [uploadIsDefault, setUploadIsDefault] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    success?: boolean;
    message?: string;
    compatibility?: any;
    errors?: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Preview Modal
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateItem | null>(null);


  // Action status message
  const [actionMessage, setActionMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Fetch active categories from DB
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await fetch("/api/public/categories");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.categories) && data.categories.length > 0) {
            setCategoriesList(data.categories);
          }
        }
      } catch (err) {
        console.warn("Could not fetch categories:", err);
      }
    }
    loadCategories();
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      fetchTemplates(page);
      return;
    }
    const timer = setTimeout(() => {
      setPage(1);
      fetchTemplates(1);
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter, search]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter && categoryFilter !== "all") params.set("category", categoryFilter);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    router.replace(qs ? `/admin/templates?${qs}` : "/admin/templates", { scroll: false });
  }, [page, statusFilter, categoryFilter, search, router]);

  const showNotification = (text: string, type: "success" | "error" = "success") => {
    if (type === "error") notify.error(text);
    else notify.success(text);
  };

  const fetchTemplates = async (targetPage = page) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(limit),
      });
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (categoryFilter !== "all") params.append("category", categoryFilter);
      if (search.trim()) params.append("search", search.trim());

      const res = await fetch(`/api/admin/templates?${params.toString()}`, {
        headers,
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setTemplates(data.templates || []);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
          setTotalRecords(data.pagination.total || 0);
        } else {
          setTotalRecords(data.total || (data.templates || []).length);
        }
      }
    } catch (err) {
      console.error("Failed to load templates:", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      fetchTemplates(newPage);
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateName || !newTemplateSlug) return;
    setCreating(true);

    try {
      const finalCategory =
        newTemplateCategory === "other"
          ? (newTemplateCustomCat || "wedding").trim().toLowerCase()
          : newTemplateCategory;

      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({
          name: newTemplateName,
          slug: newTemplateSlug,
          description: newTemplateDesc,
          category: finalCategory,
          format: newTemplateFormat,
          price: Number(newTemplatePrice) || (newTemplateFormat === "video" ? 499 : newTemplateFormat === "pdf" ? 399 : 999),
          isDefault: newTemplateIsDefault,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const createdTmpl = data.template;
        // If thumbnail was chosen, upload it now
        if (newThumbnailFile && createdTmpl?._id) {
          try {
            const thumbData = new FormData();
            thumbData.append("file", newThumbnailFile);
            const thumbRes = await fetch(`/api/admin/templates/${createdTmpl._id}/thumbnail`, {
              method: "POST",
              headers: { Authorization: token ? `Bearer ${token}` : "" },
              body: thumbData,
            });
            const thumbJson = await thumbRes.json().catch(() => null);
            if (thumbJson?.success && thumbJson.thumbnail) {
              createdTmpl.thumbnail = thumbJson.thumbnail;
            }
          } catch (tErr) {
            console.warn("Failed to upload thumbnail upon creation:", tErr);
          }
        }

        showNotification("Template created! Now upload the ZIP package.");
        setCreateModalOpen(false);
        setNewTemplateName("");
        setNewTemplateSlug("");
        setSlugManuallyEdited(false);
        setNewTemplateDesc("");
        setNewTemplateCategory("wedding");
        setNewTemplateCustomCat("");
        setNewTemplateFormat("website");
        setNewTemplatePrice(999);
        setNewTemplateIsDefault(false);
        setNewThumbnailFile(null);
        setNewThumbnailPreview(null);
        fetchTemplates();
        // Open upload modal right away with clean upload state
        setZipFile(null);
        setUploadStatus(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setSelectedTemplate(createdTmpl);
        setUploadFormat(newTemplateFormat);
        setUploadIsDefault(newTemplateIsDefault);
        setUploadModalOpen(true);
      } else {
        showNotification(data.error || "Failed to create template", "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    } finally {
      setCreating(false);
    }
  };

  const handleUploadZip = async () => {
    if (!selectedTemplate || !zipFile) return;
    setUploading(true);
    setUploadStatus(null);

    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const formData = new FormData();
      formData.append("file", zipFile);
      formData.append("format", uploadFormat);
      formData.append("isDefault", String(uploadIsDefault));

      const res = await fetch(`/api/admin/templates/${selectedTemplate._id}/upload`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setUploadStatus({
          success: true,
          message: data.message,
          compatibility: data.compatibility,
        });
        setZipFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        showNotification("Template package uploaded and deployed successfully!");
        fetchTemplates();
      } else {
        setUploadStatus({
          success: false,
          message: data.error,
          errors: data.errors,
        });
        showNotification(data.error || "Upload failed", "error");
      }
    } catch (err: any) {
      setUploadStatus({ success: false, message: err.message });
      showNotification(err.message, "error");
    } finally {
      setUploading(false);
    }
  };

  const handlePublishToggle = async (template: TemplateItem) => {
    const isPublishing = template.status !== "published";
    const endpoint = isPublishing
      ? `/api/admin/templates/${template._id}/publish`
      : `/api/admin/templates/${template._id}/unpublish`;

    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      const data = await res.json();
      if (data.success) {
        showNotification(data.message);
        fetchTemplates();
      } else {
        showNotification(data.error, "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    }
  };

  const handleRollback = async (template: TemplateItem) => {
    if (!confirm(`Are you sure you want to rollback '${template.name}' to the previous working package?`)) {
      return;
    }

    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch(`/api/admin/templates/${template._id}/restore-backup`, {
        method: "POST",
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      const data = await res.json();
      if (data.success) {
        showNotification(data.message);
        fetchTemplates();
      } else {
        showNotification(data.error, "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    }
  };

  const handleSetDefault = async (template: TemplateItem) => {
    setSettingDefaultId(template._id);
    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch(`/api/admin/templates/${template._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({ isDefault: true }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`'${template.name}' is now the Default Theme! Hero section will show this live demo.`);
        setTemplates((prev) =>
          prev.map((t) => ({
            ...t,
            isDefault: t._id === template._id,
          }))
        );
      } else {
        showNotification(data.error || "Failed to set default template", "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleThumbnailUpload = async (templateId: string, file: File) => {
    setUploadingThumbnailId(templateId);
    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/admin/templates/${templateId}/thumbnail`, {
        method: "POST",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showNotification("Template featured image/thumbnail updated successfully!");
        setTemplates((prev) =>
          prev.map((t) => (t._id === templateId ? { ...t, thumbnail: data.thumbnail } : t))
        );
        setSelectedTemplate((prev) =>
          prev && prev._id === templateId ? { ...prev, thumbnail: data.thumbnail } : prev
        );
      } else {
        showNotification(data.error || "Failed to upload thumbnail", "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    } finally {
      setUploadingThumbnailId(null);
    }
  };

  const handleDeleteTemplate = async (template: TemplateItem) => {
    const affected = template.affectedWeddingsCount || 0;
    let promptMsg = `Are you sure you want to permanently delete template '${template.name}'? All files will be removed.`;
    if (affected > 0) {
      promptMsg = `WARNING: This template is used by ${affected} active customer wedding(s)!\n\nAre you sure you want to permanently delete it?`;
    }

    if (!confirm(promptMsg)) return;

    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const url = `/api/admin/templates/${template._id}?force=true`;

      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      const data = await res.json();
      if (data.success) {
        showNotification(data.message);
        fetchTemplates();
      } else {
        showNotification(data.error, "error");
      }
    } catch (err: any) {
      showNotification(err.message, "error");
    }
  };


  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <LayoutTemplate className="w-6 h-6 text-amber-500" />
            Templates
          </h1>
        </div>

        <button
          onClick={() => {
            setSlugManuallyEdited(false);
            setCreateModalOpen(true);
          }}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-semibold text-xs px-4 py-2.5 rounded-lg transition shadow-lg shadow-amber-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Template</span>
        </button>
      </div>

      {/* Notifications */}
      {actionMessage && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
            actionMessage.type === "success"
              ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800"
              : "bg-rose-950/80 text-rose-300 border border-rose-800"
          }`}
        >
          {actionMessage.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchTemplates()}
            className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 transition"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 transition cursor-pointer sm:min-w-[180px]"
        >
          <option value="all">All Categories</option>
          {categoriesList.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="bg-zinc-900/90 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-500/60 focus:ring-1 focus:ring-amber-500/20 transition cursor-pointer sm:min-w-[160px]"
        >
          <option value="all">All Status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
        </select>
      </div>

      {/* Templates Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-500">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500 mr-2" />
          <span className="text-xs">Loading...</span>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-16 bg-zinc-900/40 border border-zinc-800 rounded-xl p-8">
          <LayoutTemplate className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-sm font-medium text-zinc-300">No templates found</p>
        </div>
      ) : (
        <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/70 text-[11px] uppercase tracking-wider text-zinc-400">
                  <th className="py-3.5 px-4 font-semibold">Template</th>
                  <th className="py-3.5 px-4 font-semibold">Category</th>
                  <th className="py-3.5 px-4 font-semibold">Format</th>
                  <th className="py-3.5 px-4 font-semibold">Price</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs">
                {templates.map((template) => {
                  const displayPrice =
                    template.price ||
                    (template.format === "video" ? 499 : template.format === "pdf" ? 399 : 999);

                  return (
                    <tr
                      key={template._id}
                      className="hover:bg-zinc-800/35 transition-colors"
                    >
                      {/* Template Thumbnail + Name + Slug */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="w-11 h-14 rounded-lg overflow-hidden bg-zinc-950 border border-zinc-800 shrink-0 flex items-center justify-center">
                            {template.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={template.thumbnail}
                                alt={template.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-zinc-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white text-sm truncate max-w-[220px]">
                              {template.name}
                            </p>
                            <p className="text-[11px] text-zinc-500 truncate max-w-[220px]">
                              /{template.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wide bg-amber-500/10 text-amber-300 border border-amber-500/25">
                          {template.category || "wedding"}
                        </span>
                      </td>

                      {/* Format */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                          {template.format === "video"
                            ? "Video"
                            : template.format === "pdf"
                            ? "PDF"
                            : "Website"}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3 px-4 whitespace-nowrap font-semibold text-amber-400">
                        ₹{displayPrice}
                      </td>

                      {/* Status + Hero Demo badge */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                              template.status === "published"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"
                                : template.status === "draft"
                                ? "bg-amber-500/10 text-amber-300 border border-amber-500/25"
                                : template.status === "unpublished"
                                ? "bg-zinc-800 text-zinc-400 border border-zinc-700/60"
                                : "bg-rose-500/10 text-rose-400 border border-rose-500/25"
                            }`}
                          >
                            {template.status}
                          </span>
                          {template.isDefault && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-400/15 text-amber-300 border border-amber-400/40">
                              <Sparkles className="w-2.5 h-2.5" />
                              Hero Demo
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions: Edit (all actions inside editor), Preview, Delete */}
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/templates/${template._id}/edit`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold border border-amber-500/30 transition cursor-pointer"
                            title="Edit Details (Category, Format, Price, Thumbnail)"
                          >
                            <LayoutTemplate className="w-3.5 h-3.5 text-amber-400" />
                            <span>Edit</span>
                          </Link>

                          <Link
                            href={`/admin/templates/${template._id}/editor`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium border border-zinc-700/60 transition cursor-pointer"
                            title="Open Code & Theme Editor"
                          >
                            <Code2 className="w-3.5 h-3.5 text-amber-400" />
                            <span>Code</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              setPreviewTemplate(template);
                              setPreviewModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium border border-zinc-700/60 transition cursor-pointer"
                            title="Preview Template"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteTemplate(template)}
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition cursor-pointer"
                            title="Delete Template"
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
          <div className="px-4 py-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400 bg-zinc-950/60">
            <span>
              Showing{" "}
              <span className="font-semibold text-white">
                {totalRecords === 0 ? 0 : (page - 1) * limit + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-white">
                {Math.min(page * limit, totalRecords)}
              </span>{" "}
              of <span className="font-semibold text-white">{totalRecords}</span> templates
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
        </div>
      )}

      {/* =========================================================================
          MODAL 1: CREATE NEW TEMPLATE
         ========================================================================= */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 relative">
            <button
              onClick={() => setCreateModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-lg font-bold text-white tracking-tight mb-4">
              New Template
            </h2>

            <form onSubmit={handleCreateTemplate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Template Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Palace Wedding"
                    value={newTemplateName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewTemplateName(val);
                      if (!slugManuallyEdited) {
                        setNewTemplateSlug(
                          val
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-+|-+$/g, "")
                        );
                      }
                    }}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    URL Slug * (Unique)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. royal-palace-wedding"
                    value={newTemplateSlug}
                    onChange={(e) => {
                      setSlugManuallyEdited(true);
                      setNewTemplateSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, "-")
                          .replace(/-+/g, "-")
                      );
                    }}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Format + Price + Category in aligned grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Format *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "website", label: "Website", Icon: HiOutlineGlobeAlt },
                      { id: "video", label: "Video", Icon: HiOutlinePlay },
                      { id: "pdf", label: "PDF", Icon: HiOutlineDocumentText },
                    ].map((fmt) => {
                      const FormatIcon = fmt.Icon;
                      return (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => {
                            setNewTemplateFormat(fmt.id as "website" | "video" | "pdf");
                            if (fmt.id === "website") setNewTemplatePrice(999);
                            else if (fmt.id === "video") setNewTemplatePrice(499);
                            else setNewTemplatePrice(399);
                          }}
                          className={`h-[34px] px-2.5 rounded-lg border transition cursor-pointer flex items-center justify-center gap-1.5 text-xs font-medium ${
                            newTemplateFormat === fmt.id
                              ? "bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-xs"
                              : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                          }`}
                        >
                          <FormatIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{fmt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Price (₹) *
                    </label>
                    <input
                      type="number"
                      placeholder="999"
                      value={newTemplatePrice}
                      onChange={(e) => setNewTemplatePrice(e.target.value)}
                      className="w-full h-[34px] bg-zinc-950 border border-zinc-800 rounded-lg px-3 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Category *
                    </label>
                    <select
                      value={newTemplateCategory}
                      onChange={(e) => setNewTemplateCategory(e.target.value)}
                      className="w-full h-[34px] bg-zinc-950 border border-zinc-800 rounded-lg px-3 text-xs text-white focus:outline-none focus:border-amber-500 capitalize cursor-pointer"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat.slug} value={cat.slug} className="bg-zinc-900 text-white">
                          {cat.name}
                        </option>
                      ))}
                      <option value="other" className="bg-zinc-900 text-white">
                        + Custom
                      </option>
                    </select>
                  </div>

                  {newTemplateCategory === "other" && (
                    <div className="col-span-2">
                      <input
                        type="text"
                        required
                        placeholder="Custom category slug (e.g. sangeet)"
                        value={newTemplateCustomCat}
                        onChange={(e) => setNewTemplateCustomCat(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    placeholder="Short description..."
                    value={newTemplateDesc}
                    onChange={(e) => setNewTemplateDesc(e.target.value)}
                    className="w-full h-[84px] resize-none bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Featured Image / Thumbnail Upload */}
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Thumbnail
                  </label>
                  <div
                    onClick={() => createThumbnailRef.current?.click()}
                    className="border-2 border-dashed border-zinc-800 hover:border-amber-500/60 rounded-xl px-3 h-[84px] text-center cursor-pointer bg-zinc-950/60 transition flex items-center justify-center gap-3"
                  >
                    {newThumbnailPreview ? (
                      <div className="flex items-center gap-3 w-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={newThumbnailPreview}
                          alt="Preview"
                          className="w-12 h-12 rounded-lg object-cover border border-zinc-700 shrink-0"
                        />
                        <div className="text-left flex-1 min-w-0">
                          <p className="text-xs text-white font-medium truncate">{newThumbnailFile?.name}</p>
                          <p className="text-[11px] text-emerald-400">Click to replace</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setNewThumbnailFile(null);
                            setNewThumbnailPreview(null);
                          }}
                          className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-zinc-800"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <ImageIcon className="w-5 h-5 text-amber-500 shrink-0" />
                        <span className="text-xs">Upload Thumbnail</span>
                      </div>
                    )}
                    <input
                      ref={createThumbnailRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setNewThumbnailFile(f);
                          setNewThumbnailPreview(URL.createObjectURL(f));
                        }
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Default Theme Checkbox + Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-zinc-800">
                <label
                  htmlFor="newTemplateIsDefault"
                  className="inline-flex items-center gap-2.5 px-3 py-2 bg-zinc-950/80 border border-zinc-800 hover:border-amber-500/40 rounded-lg text-xs cursor-pointer transition select-none"
                >
                  <input
                    type="checkbox"
                    id="newTemplateIsDefault"
                    checked={newTemplateIsDefault}
                    onChange={(e) => setNewTemplateIsDefault(e.target.checked)}
                    className="sr-only"
                  />
                  <span
                    className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                      newTemplateIsDefault ? "bg-amber-500" : "bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                        newTemplateIsDefault ? "translate-x-3.5" : "translate-x-0"
                      }`}
                    />
                  </span>
                  <span className={`font-medium flex items-center gap-1.5 ${newTemplateIsDefault ? "text-amber-300" : "text-zinc-300"}`}>
                    <Sparkles className={`w-3.5 h-3.5 ${newTemplateIsDefault ? "text-amber-400" : "text-zinc-500"}`} />
                    <span>Default Hero Demo</span>
                  </span>
                </label>

                <div className="flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-black flex items-center gap-1.5 cursor-pointer"
                  >
                    {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Continue to Upload ZIP</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: UPLOAD ZIP PACKAGE
         ========================================================================= */}
      {uploadModalOpen && selectedTemplate && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden relative shadow-2xl">
            {/* Fixed Modal Header */}
            <div className="px-6 pt-5 pb-4 border-b border-zinc-800 shrink-0 relative">
              <button
                type="button"
                onClick={() => {
                  setUploadModalOpen(false);
                  setZipFile(null);
                  setUploadStatus(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-lg font-bold text-white tracking-tight mb-0.5 flex items-center gap-2 pr-6">
                <Upload className="w-5 h-5 text-amber-500" />
                Upload Package
              </h2>
              <p className="text-xs text-zinc-400">
                <span className="text-amber-400 font-semibold">{selectedTemplate.name}</span>
              </p>
            </div>

            {/* Scrollable Modal Body */}
            <div className="px-6 py-4 overflow-y-auto flex-1 space-y-4">
              {/* Warning if existing weddings will be affected */}
              {(selectedTemplate.affectedWeddingsCount || 0) > 0 && (
                <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/60 text-xs text-amber-300 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Global Update Notice:</p>
                    <p className="text-zinc-400 mt-0.5">
                      This template is actively used by <strong className="text-amber-300">{selectedTemplate.affectedWeddingsCount}</strong> live customer website(s).
                      Their design will update automatically upon publishing. Customer data will remain 100% intact.
                    </p>
                  </div>
                </div>
              )}

              {/* Template Type / Format Confirmation */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Template Type / Format *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "website", label: "Website", Icon: HiOutlineGlobeAlt },
                    { id: "video", label: "Video", Icon: HiOutlinePlay },
                    { id: "pdf", label: "PDF", Icon: HiOutlineDocumentText },
                  ].map((fmt) => {
                    const FormatIcon = fmt.Icon;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setUploadFormat(fmt.id as "website" | "video" | "pdf")}
                        className={`py-2 px-3 rounded-lg border text-center transition cursor-pointer font-medium text-xs flex items-center justify-center gap-1.5 ${
                          uploadFormat === fmt.id
                            ? "bg-amber-500/20 border-amber-500/60 text-amber-300 shadow-xs"
                            : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                        }`}
                      >
                        <FormatIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{fmt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Set as Default Theme Toggle */}
              <label
                htmlFor="uploadIsDefault"
                className="flex items-center justify-between gap-3 p-3 bg-zinc-950/80 border border-zinc-800 hover:border-amber-500/40 rounded-xl cursor-pointer transition select-none"
              >
                <span className={`text-xs font-medium flex items-center gap-1.5 ${uploadIsDefault ? "text-amber-300" : "text-zinc-300"}`}>
                  <Sparkles className={`w-3.5 h-3.5 ${uploadIsDefault ? "text-amber-400" : "text-zinc-500"}`} />
                  <span>Set as Default Theme</span>
                </span>
                <input
                  type="checkbox"
                  id="uploadIsDefault"
                  checked={uploadIsDefault}
                  onChange={(e) => setUploadIsDefault(e.target.checked)}
                  className="sr-only"
                />
                <span
                  className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                    uploadIsDefault ? "bg-amber-500" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                      uploadIsDefault ? "translate-x-3.5" : "translate-x-0"
                    }`}
                  />
                </span>
              </label>

              {/* Thumbnail / Featured Image in Modal 2 */}
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5 flex items-center justify-between">
                  <span>Featured Image / Thumbnail</span>
                  {selectedTemplate.thumbnail && (
                    <span className="text-[11px] text-emerald-400">✓ Active Thumbnail</span>
                  )}
                </label>
                <div className="flex items-center gap-3 p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                  {selectedTemplate.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedTemplate.thumbnail}
                      alt={selectedTemplate.name}
                      className="w-12 h-12 rounded-lg object-cover border border-zinc-700 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                      <ImageIcon className="w-6 h-6 text-zinc-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white font-medium truncate">
                      {selectedTemplate.thumbnail ? "Thumbnail image is active" : "No image uploaded yet"}
                    </p>
                    <label className="inline-block mt-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 cursor-pointer">
                      {uploadingThumbnailId === selectedTemplate._id ? "Uploading image..." : "Upload / Replace Image"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingThumbnailId === selectedTemplate._id}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f && selectedTemplate) {
                            handleThumbnailUpload(selectedTemplate._id, f);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* File Drop Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer bg-zinc-950/40 transition ${
                  uploadStatus?.success && !zipFile
                    ? "border-emerald-700/70 hover:border-emerald-500"
                    : "border-zinc-700 hover:border-amber-500"
                }`}
              >
                <FileCode className={`w-8 h-8 mx-auto mb-2 ${uploadStatus?.success && !zipFile ? "text-emerald-400" : "text-zinc-500"}`} />
                <p className="text-xs font-medium text-zinc-200">
                  {zipFile
                    ? zipFile.name
                    : uploadStatus?.success
                      ? "Package uploaded (click to replace)"
                      : "Select .zip file"}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  {zipFile
                    ? `${(zipFile.size / 1024 / 1024).toFixed(2)} MB`
                    : "Max 100MB (50MB per file)"}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setZipFile(e.target.files[0]);
                      setUploadStatus(null);
                    }
                  }}
                />
              </div>

              {/* Status Feedback */}
              {uploadStatus && (
                <div
                  className={`p-3.5 rounded-lg text-xs ${
                    uploadStatus.success
                      ? "bg-emerald-950/60 border border-emerald-800 text-emerald-200"
                      : "bg-rose-950/60 border border-rose-800 text-rose-200"
                  }`}
                >
                  <p className="font-semibold">{uploadStatus.message}</p>
                  {uploadStatus.compatibility && (
                    <div className="mt-2 text-[11px] text-zinc-300 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <span>Compatibility:</span>
                        {uploadStatus.compatibility.compatible ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Fully Compatible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <AlertTriangle className="w-3.5 h-3.5" /> Breaking Changes Detected
                          </span>
                        )}
                      </p>
                      {uploadStatus.compatibility.breakingChanges?.length > 0 && (
                        <ul className="list-disc pl-4 text-rose-300">
                          {uploadStatus.compatibility.breakingChanges.map((b: string, i: number) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fixed Modal Footer */}
            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/95 shrink-0 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setUploadModalOpen(false);
                  setZipFile(null);
                  setUploadStatus(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  uploadStatus?.success && !zipFile
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {uploadStatus?.success && !zipFile ? "Done" : "Close"}
              </button>
              {(!uploadStatus?.success || zipFile) && (
                <button
                  type="button"
                  disabled={!zipFile || uploading}
                  onClick={handleUploadZip}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white flex items-center gap-1.5 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Validating &amp; Deploying...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload &amp; Extract</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: LIVE PREVIEW
         ========================================================================= */}
      {previewModalOpen && previewTemplate && (
        <div className="fixed inset-0 z-50 bg-black/85 flex flex-col p-4 sm:p-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-t-xl px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Eye className="w-4 h-4 text-amber-500" />
              <div>
                <h3 className="text-base font-semibold text-white">
                  Live Preview: {previewTemplate.name}
                </h3>
                <span className="text-[11px] text-zinc-400">
                  Rendered with sample couple data &amp; active CSS variables
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`/api/public/templates/${previewTemplate.slug}/preview`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 px-2.5 py-1 bg-zinc-800 rounded"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open in New Tab</span>
              </a>
              <button
                onClick={() => setPreviewModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 bg-zinc-950 rounded-b-xl overflow-hidden border-x border-b border-zinc-800">
            <iframe
              src={`/api/public/templates/${previewTemplate.slug}/preview`}
              className="w-full h-full border-0"
              title="Template Preview"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        </div>
      )}


    </div>
  );
}

export default function AdminTemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </div>
      }
    >
      <AdminTemplatesContent />
    </Suspense>
  );
}
