"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  HelpCircle,
  Plus,
  Trash2,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Save,
} from "lucide-react";

interface FaqQA {
  question: string;
  answer: string;
}

function FaqFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEditing = Boolean(editId);

  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [items, setItems] = useState<FaqQA[]>([{ question: "", answer: "" }]);

  const getHeaders = (withJson = false): Record<string, string> => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_super_admin_token")
        : null;
    const headers: Record<string, string> = {};
    if (withJson) headers["Content-Type"] = "application/json";
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  useEffect(() => {
    if (!editId) {
      setLoading(false);
      return;
    }

    async function loadFaqGroup() {
      try {
        const res = await fetch(`/api/super-admin/faqs/${editId}`, {
          headers: getHeaders(),
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok || !data.success || !data.faq) {
          throw new Error(data.error || "Failed to load FAQ group");
        }
        setName(data.faq.name || "");
        setSlug(data.faq.slug || "");
        setItems(
          Array.isArray(data.faq.items) && data.faq.items.length > 0
            ? data.faq.items.map((i: FaqQA) => ({
                question: i.question || "",
                answer: i.answer || "",
              }))
            : [{ question: "", answer: "" }]
        );
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load FAQ group");
      } finally {
        setLoading(false);
      }
    }

    loadFaqGroup();
  }, [editId]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing) {
      const autoSlug = val
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(autoSlug);
    }
  };

  const handleAddFaqRow = () => {
    setItems((prev) => [...prev, { question: "", answer: "" }]);
  };

  const handleRemoveFaqRow = (index: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleItemChange = (index: number, field: keyof FaqQA, value: string) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const validItems = items
      .map((i) => ({ question: i.question.trim(), answer: i.answer.trim() }))
      .filter((i) => i.question && i.answer);

    if (validItems.length === 0) {
      setError("Please add at least one complete Question and Answer.");
      setSaving(false);
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        items: validItems,
      };

      const url = isEditing ? `/api/super-admin/faqs/${editId}` : "/api/super-admin/faqs";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getHeaders(true),
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save FAQ group");
      }

      router.push("/admin/faqs");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error saving FAQ group");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <Link
            href="/admin/faqs"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-amber-400 mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to FAQs</span>
          </Link>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-amber-400" />
            {isEditing ? "Edit FAQ Group" : "Create FAQ Group"}
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Set a group name, slug (e.g. <code className="text-amber-400">home</code>,{" "}
            <code className="text-amber-400">contact</code>), and add multiple questions &amp; answers.
          </p>
        </div>
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSave}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6"
      >
        {error && (
          <div className="p-3 rounded-lg bg-rose-950 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Name & Slug */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300 block">
                Group Name <span className="text-amber-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Home FAQ"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-600 focus:outline-hidden focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300 block">
                Slug <span className="text-amber-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. home or contact"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-600 font-mono focus:outline-hidden focus:border-amber-500"
              />
              <span className="text-[10px] text-zinc-500 block">
                API Endpoint:{" "}
                <code className="text-amber-400">
                  /api/public/faqs?slug={slug || "home"}
                </code>
              </span>
            </div>
          </div>

          {/* Right Column: Multiple FAQ Items */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300">
                FAQ Questions &amp; Answers ({items.length})
              </label>
              <button
                type="button"
                onClick={handleAddFaqRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-semibold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-zinc-400">
                      Question #{idx + 1}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFaqRow(idx)}
                        className="text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                        title="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Enter question..."
                    value={item.question}
                    onChange={(e) => handleItemChange(idx, "question", e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-600 focus:outline-hidden focus:border-amber-500"
                  />

                  <textarea
                    required
                    rows={3}
                    placeholder="Enter answer..."
                    value={item.answer}
                    onChange={(e) => handleItemChange(idx, "answer", e.target.value)}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-600 focus:outline-hidden focus:border-amber-500 resize-y"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3">
          <Link
            href="/admin/faqs"
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold uppercase tracking-wider transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isEditing ? "Update FAQ Group" : "Create FAQ Group"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default function FaqFormPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        </div>
      }
    >
      <FaqFormInner />
    </Suspense>
  );
}
