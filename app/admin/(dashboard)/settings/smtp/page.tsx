"use client";

import { useEffect, useState } from "react";
import {
  Mail,
  Save,
  Check,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Send,
  ShieldCheck,
} from "lucide-react";

interface SmtpFormState {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

export default function SmtpSettingsPage() {
  const [smtp, setSmtp] = useState<SmtpFormState>({
    host: "",
    port: 587,
    secure: false,
    user: "",
    pass: "",
    fromEmail: "",
    fromName: "Mangal Patrika",
  });
  const [hasExistingPass, setHasExistingPass] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [testEmail, setTestEmail] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; type: "success" | "error" } | null>(
    null
  );

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem("shaadi_super_admin_token");
        const res = await fetch("/api/super-admin/settings", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          const s = data?.settings?.smtp;
          if (s) {
            setSmtp({
              host: s.host || "",
              port: Number(s.port) || 587,
              secure: Boolean(s.secure),
              user: s.user || "",
              pass: s.pass || "",
              fromEmail: s.fromEmail || "",
              fromName: s.fromName || data?.settings?.siteName || "Mangal Patrika",
            });
            setHasExistingPass(Boolean(s.pass));
          }
        }
      } catch (err) {
        console.error("Failed to load SMTP settings", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch("/api/super-admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({ smtp }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save SMTP settings");
      }
      if (smtp.pass.trim()) setHasExistingPass(true);
      setFeedback({
        text: "SMTP settings saved! All OTP and system emails will now use these credentials.",
        type: "success",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save SMTP settings";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleTestSmtp = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const token = localStorage.getItem("shaadi_super_admin_token");
      const res = await fetch("/api/super-admin/smtp/test", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
        body: JSON.stringify({
          smtp,
          testEmail: testEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "SMTP verification failed");
      }
      setFeedback({ text: data.message, type: "success" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "SMTP test failed";
      setFeedback({ text: msg, type: "error" });
    } finally {
      setTesting(false);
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
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-zinc-800 pb-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Mail className="w-4 h-4 text-amber-400" />
          <span>SMTP &amp; Email Settings</span>
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Configure SMTP credentials for OTP login &amp; transactional emails. Overrides <code>.env</code> values when set.
        </p>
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

      <form
        onSubmit={handleSave}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 text-xs"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium text-zinc-300 mb-1">
              SMTP Host <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={smtp.host}
              onChange={(e) => setSmtp({ ...smtp, host: e.target.value })}
              placeholder="smtp.gmail.com"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Port <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                required
                value={smtp.port}
                onChange={(e) => {
                  const p = Number(e.target.value) || 587;
                  setSmtp({ ...smtp, port: p, secure: p === 465 });
                }}
                placeholder="587"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 cursor-pointer text-zinc-300">
                <input
                  type="checkbox"
                  checked={smtp.secure}
                  onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })}
                  className="rounded bg-zinc-950 border-zinc-700 text-amber-500"
                />
                <span>Use SSL (465)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">
              SMTP Username / Email <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={smtp.user}
              onChange={(e) => setSmtp({ ...smtp, user: e.target.value })}
              placeholder="you@domain.com"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">
              SMTP Password / App Password{" "}
              {!hasExistingPass && <span className="text-rose-400">*</span>}
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required={!hasExistingPass}
                value={smtp.pass}
                onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })}
                placeholder={
                  hasExistingPass
                    ? "Saved (leave blank to keep existing)"
                    : "Enter SMTP password"
                }
                className="w-full px-3 py-2 pr-9 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">From Email</label>
            <input
              type="email"
              value={smtp.fromEmail}
              onChange={(e) => setSmtp({ ...smtp, fromEmail: e.target.value })}
              placeholder="noreply@domain.com (optional, defaults to Username)"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block font-medium text-zinc-300 mb-1">From Name</label>
            <input
              type="text"
              value={smtp.fromName}
              onChange={(e) => setSmtp({ ...smtp, fromName: e.target.value })}
              placeholder="Mangal Patrika"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Test & Save */}
        <div className="pt-3 border-t border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Optional: test recipient email"
              className="w-full sm:max-w-xs px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleTestSmtp}
              disabled={testing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold border border-zinc-700 transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              {testing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : testEmail.trim() ? (
                <Send className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{testing ? "Testing..." : testEmail.trim() ? "Send Test" : "Verify SMTP"}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving..." : "Save SMTP Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
