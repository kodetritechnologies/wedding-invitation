"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  ArrowRight,
  Loader2,
  KeyRound,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("againnn94@gmail.com");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [testModeHint, setTestModeHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [quickFilled, setQuickFilled] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; otp?: string }>({});

  // Check if Super Admin is already logged in
  useEffect(() => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_super_admin_token")
        : null;

    if (!token) return;

    async function checkSession() {
      setCheckingAuth(true);
      try {
        const headers: Record<string, string> = {
          Authorization: `Bearer ${token}`,
        };

        const res = await fetch("/api/auth/super-admin/me", {
          headers,
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.superAdmin) {
            router.replace("/admin/dashboard");
            return;
          }
        }
      } catch {
        // Stay on login page
      } finally {
        setCheckingAuth(false);
      }
    }

    checkSession();
  }, []);

  const handleQuickFill = () => {
    setEmail("againnn94@gmail.com");
    if (step === "otp") {
      setOtp("1234");
    }
    setQuickFilled(true);
    setError("");
    setFieldErrors({});
    setTimeout(() => setQuickFilled(false), 2000);
  };

  const validateEmail = (): boolean => {
    const errs: { email?: string } = {};
    const emailTrimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailTrimmed) {
      errs.email = "Admin email enter karein.";
    } else if (!emailRegex.test(emailTrimmed)) {
      errs.email = "Valid email address enter karein.";
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateEmail()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email.trim(), role: "admin" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "OTP send failed");
      }
      setTestModeHint(data.message || "Test Mode: OTP 1234 enter karein.");
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!otp.trim()) {
      setFieldErrors({ otp: "OTP enter karein." });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/super-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Super Admin credentials invalid");
      }

      if (data.token) {
        localStorage.setItem("shaadi_super_admin_token", data.token);
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/dashboard");
      }, 500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setError(msg);
      setLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100 p-4 font-sans">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-6 shadow-xl">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-block mb-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-dark.png"
              alt="Mangal Patrika"
              className="h-16 w-auto mx-auto object-contain drop-shadow-[0_2px_10px_rgba(245,158,11,0.2)]"
            />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Super Admin Login
          </h1>
          <p className="text-xs text-zinc-400">
            Mangal Patrika Control Panel &bull; Kodetri Technologies
          </p>
        </div>

        {/* Quick-Fill Helper for Testing */}
        <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2">
          <span className="text-xs text-zinc-400">Master Credentials:</span>
          <button
            type="button"
            onClick={handleQuickFill}
            className="text-xs font-semibold text-amber-400 hover:text-amber-300 bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 rounded-lg transition flex items-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {quickFilled ? "Loaded!" : "Auto-Fill"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 rounded-lg bg-red-950 border border-red-800 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success message */}
        {success && (
          <div className="p-3 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Login successful! Opening dashboard...</span>
          </div>
        )}

        {/* Form */}
        {step === "email" ? (
          <form onSubmit={handleSendOtp} noValidate className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${fieldErrors.email ? "text-red-400" : "text-zinc-500"}`} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="againnn94@gmail.com"
                  className={`w-full pl-9 pr-4 py-2.5 bg-zinc-950 rounded-xl border text-white placeholder-zinc-500 text-sm focus:outline-none transition ${
                    fieldErrors.email
                      ? "border-red-500 focus:border-red-400"
                      : "border-zinc-800 focus:border-amber-500"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.email}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2 shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4 text-sm">
            {testModeHint && (
              <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-800/70 text-amber-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{testModeHint}</span>
              </div>
            )}

            <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs">
              <span className="text-zinc-300 truncate">{email}</span>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setError("");
                }}
                className="text-amber-400 font-semibold hover:underline ml-2 shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Enter OTP
              </label>
              <div className="relative">
                <KeyRound className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${fieldErrors.otp ? "text-red-400" : "text-zinc-500"}`} />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    if (fieldErrors.otp) {
                      setFieldErrors((prev) => ({ ...prev, otp: undefined }));
                    }
                  }}
                  placeholder="1234"
                  className={`w-full pl-9 pr-4 py-2.5 bg-zinc-950 rounded-xl border text-white placeholder-zinc-500 text-sm tracking-widest font-bold focus:outline-none transition ${
                    fieldErrors.otp
                      ? "border-red-500 focus:border-red-400"
                      : "border-zinc-800 focus:border-amber-500"
                  }`}
                />
              </div>
              {fieldErrors.otp && (
                <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.otp}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-zinc-950 font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2 shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Verify &amp; Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="pt-4 border-t border-zinc-800 text-center space-y-2">
          <Link
            href="/?login=true"
            className="text-xs text-zinc-400 hover:text-zinc-200 transition"
          >
            &larr; Switch to Business Admin Login
          </Link>
          <p className="text-[11px] text-zinc-500">
            Partner by{" "}
            <a
              href="https://www.kodetri.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 hover:text-amber-300 font-medium underline underline-offset-2"
            >
              Kodetri Technologies
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
