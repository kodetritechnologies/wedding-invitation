"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wand2,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Rocket,
  Image as ImageIcon,
  FileArchive,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface ConvertedResult {
  name: string;
  slug: string;
  description: string;
  manifest: {
    name: string;
    description?: string;
    category?: string;
    entry: string;
    version?: string;
    customerFields: { key: string; label: string; type: string; required?: boolean }[];
    designSettings: { key: string; label: string; type: string; default?: any }[];
  };
  validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
  };
  zipBase64: string;
  zipSizeBytes: number;
  thumbnailBase64: string | null;
  thumbnailMimeType: string | null;
  thumbnailWarning?: string;
  fileList: string[];
  warnings: string[];
}

function getAuthHeaders(): Record<string, string> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("shaadi_super_admin_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export default function ThemeConverterPage() {
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState("wedding");
  const [converting, setConverting] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deploySuccess, setDeploySuccess] = useState<string | null>(null);

  const [result, setResult] = useState<ConvertedResult | null>(null);
  const [themeName, setThemeName] = useState("");
  const [themeSlug, setThemeSlug] = useState("");
  const [themeDescription, setThemeDescription] = useState("");

  useEffect(() => {
    async function checkConfig() {
      try {
        const res = await fetch("/api/admin/theme-converter/convert", {
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setApiConfigured(Boolean(data.configured));
        }
      } catch {
        setApiConfigured(null);
      }
    }
    checkConfig();
  }, []);

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a raw template .zip file first.");
      return;
    }

    setError(null);
    setDeploySuccess(null);
    setConverting(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);

      const res = await fetch("/api/admin/theme-converter/convert", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Conversion failed");
      }

      const conv: ConvertedResult = data.result;
      setResult(conv);
      setThemeName(conv.name);
      setThemeSlug(conv.slug);
      setThemeDescription(conv.description);
    } catch (err: any) {
      setError(err.message || "Something went wrong while converting the template.");
    } finally {
      setConverting(false);
    }
  };

  const handleDownloadZip = () => {
    if (!result) return;
    const blob = base64ToBlob(result.zipBase64, "application/zip");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${themeSlug || result.slug}-template.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadThumbnail = () => {
    if (!result?.thumbnailBase64) return;
    const mime = result.thumbnailMimeType || "image/jpeg";
    const ext = mime.includes("png") ? "png" : "jpg";
    const blob = base64ToBlob(result.thumbnailBase64, mime);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${themeSlug || result.slug}-thumbnail.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDeploy = async () => {
    if (!result) return;
    setError(null);
    setDeploySuccess(null);
    setDeploying(true);

    try {
      const res = await fetch("/api/admin/theme-converter/deploy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        credentials: "include",
        body: JSON.stringify({
          name: themeName || result.name,
          slug: themeSlug || result.slug,
          description: themeDescription || result.description,
          category,
          zipBase64: result.zipBase64,
          thumbnailBase64: result.thumbnailBase64,
          thumbnailMimeType: result.thumbnailMimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to deploy template");
      }

      setDeploySuccess(
        `Template "${data.template.name}" deployed as draft in Templates! You can publish it from the Templates page.`
      );
    } catch (err: any) {
      setError(err.message || "Deployment failed.");
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Wand2 className="w-6 h-6 text-amber-400" />
            AI Theme Converter
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Upload any raw HTML/CSS/JS template ZIP to auto-generate{" "}
            <code className="text-amber-300">manifest.json</code>, dynamic placeholders, luxury
            theme name, thumbnail, and ready-to-upload ZIP.
          </p>
        </div>
        <Link
          href="/admin/templates"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium border border-zinc-700 transition self-start"
        >
          <span>View All Templates</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* API Key Status Banner */}
      {apiConfigured === false && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-200">
            <p className="font-semibold">GEMINI_API_KEY is not set in .env</p>
            <p className="text-amber-300/80 text-xs mt-1">
              Add your Google Gemini API key to <code className="bg-zinc-900 px-1.5 py-0.5 rounded">GEMINI_API_KEY=...</code> in{" "}
              <code className="bg-zinc-900 px-1.5 py-0.5 rounded">.env</code> and restart the server to enable AI conversion &amp; thumbnail generation.
            </p>
          </div>
        </div>
      )}

      {/* Upload Form */}
      <form
        onSubmit={handleConvert}
        className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Raw Template ZIP File
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 hover:border-amber-500/60 rounded-xl p-6 cursor-pointer bg-zinc-950/60 transition">
              <Upload className="w-8 h-8 text-amber-400 mb-2" />
              <span className="text-sm font-medium text-zinc-200">
                {file ? file.name : "Click to select raw template .zip or .html"}
              </span>
              <span className="text-xs text-zinc-500 mt-1">
                {file
                  ? `${(file.size / 1024).toFixed(1)} KB`
                  : "Upload a .zip package or a single .html file"}
              </span>
              <input
                type="file"
                accept=".zip,.html,.htm"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                <option value="wedding">Wedding</option>
                <option value="engagement">Engagement</option>
                <option value="reception">Reception</option>
                <option value="birthday">Birthday</option>
                <option value="anniversary">Anniversary</option>
                <option value="housewarming">House Warming</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={converting || !file}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 font-semibold text-sm transition"
            >
              {converting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Converting with Gemini AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Convert &amp; Generate</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Error / Success Alerts */}
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex items-start gap-3 text-sm text-red-200">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {deploySuccess && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex items-center justify-between gap-3 text-sm text-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{deploySuccess}</span>
          </div>
          <Link
            href="/admin/templates"
            className="px-3 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 font-semibold text-xs shrink-0 hover:bg-emerald-400"
          >
            Go to Templates
          </Link>
        </div>
      )}

      {/* Result Section */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Metadata & Thumbnail */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-400" />
                  Generated Thumbnail
                </h2>
                {result.thumbnailBase64 && (
                  <button
                    type="button"
                    onClick={handleDownloadThumbnail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-xs font-medium border border-zinc-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                )}
              </div>

              {result.thumbnailBase64 ? (
                <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 aspect-video">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`data:${result.thumbnailMimeType || "image/jpeg"};base64,${result.thumbnailBase64}`}
                    alt={themeName}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-center text-xs text-zinc-400">
                  {result.thumbnailWarning || "No thumbnail generated."}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5 space-y-3">
              <h2 className="text-base sm:text-lg font-semibold text-white uppercase tracking-wider">
                Theme Details (Editable)
              </h2>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Theme Name</label>
                <input
                  value={themeName}
                  onChange={(e) => setThemeName(e.target.value)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Slug</label>
                <input
                  value={themeSlug}
                  onChange={(e) => setThemeSlug(e.target.value)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={themeDescription}
                  onChange={(e) => setThemeDescription(e.target.value)}
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Right: ZIP Package, Validation & Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileArchive className="w-5 h-5 text-amber-400" />
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-white">
                      Converted Template ZIP
                    </h2>
                    <p className="text-xs text-zinc-400">
                      {result.fileList.length} files · {(result.zipSizeBytes / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    result.validation.valid
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-red-500/15 text-red-300 border border-red-500/30"
                  }`}
                >
                  {result.validation.valid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      ZipValidator Passed
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Validation Issues
                    </>
                  )}
                </span>
              </div>

              {!result.validation.valid && result.validation.errors.length > 0 && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-xs text-red-200 space-y-1">
                  {result.validation.errors.map((err, i) => (
                    <p key={i}>• {err}</p>
                  ))}
                </div>
              )}

              {result.warnings.length > 0 && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-200 space-y-1">
                  {result.warnings.map((w, i) => (
                    <p key={i}>• {w}</p>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium border border-zinc-700 transition"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Download ZIP</span>
                </button>

                <button
                  type="button"
                  onClick={handleDeploy}
                  disabled={deploying || !result.validation.valid}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-zinc-950 text-sm font-semibold transition"
                >
                  {deploying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Deploying...</span>
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4" />
                      <span>Deploy Directly to Templates</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Manifest Summary */}
            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3.5">
                  <p className="text-xs text-zinc-400">Customer Fields</p>
                  <p className="text-xl font-bold text-white mt-0.5">
                    {result.manifest.customerFields.length}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3.5">
                  <p className="text-xs text-zinc-400">Design Settings</p>
                  <p className="text-xl font-bold text-white mt-0.5">
                    {result.manifest.designSettings.length}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Detected Customer Fields
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {result.manifest.customerFields.map((f) => (
                    <span
                      key={f.key}
                      className="px-2 py-1 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 font-mono"
                    >
                      {`{{${f.key}}}`}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                  Package File Tree
                </p>
                <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 max-h-40 overflow-y-auto text-xs font-mono text-zinc-400 space-y-0.5">
                  {result.fileList.map((p) => (
                    <div key={p}>{p}</div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
