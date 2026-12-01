"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  KeyRound,
  Mail,
  ArrowRight,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: { name: string; email: string }) => void;
  redirectAfterLogin?: string;
}

export default function LoginModal({
  isOpen,
  onClose,
  onSuccess,
  redirectAfterLogin = "/dashboard",
}: LoginModalProps) {
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"identifier" | "otp">("identifier");
  const [testModeHint, setTestModeHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; otp?: string }>({});

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    // Prevent background scrolling
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setError("");
      setFieldErrors({});
      setLoading(false);
      setStep("identifier");
      setOtp("");
      setTestModeHint("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validateIdentifier = (): boolean => {
    const errs: { identifier?: string } = {};
    const val = identifier.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    const digits = val.replace(/[^0-9]/g, "");

    if (!val) {
      errs.identifier = "Kripya apna email ya mobile number enter karein.";
    } else if (!isEmail && digits.length < 10) {
      errs.identifier = "Valid email (name@gmail.com) ya 10-digit mobile number enter karein.";
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validateIdentifier()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), role: "client" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "OTP bhejne me dikkat aayi.");
      }
      setTestModeHint(data.message || "OTP aapke email par bhej diya gaya hai.");
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!otp.trim()) {
      setFieldErrors({ otp: "Kripya 4-digit OTP enter karein." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), otp: otp.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "OTP verification failed.");
      }

      if (data.token) {
        localStorage.setItem("shaadi_auth_token", data.token);
        localStorage.setItem("token", data.token);
      }

      if (onSuccess && (data.user || data.admin)) {
        const u = data.user || data.admin;
        onSuccess({ name: u.name, email: u.email });
      }

      onClose();

      if (redirectAfterLogin) {
        window.location.href = redirectAfterLogin;
      } else {
        window.location.reload();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Backdrop click dismiss */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Modal Card */}
      <div
        className="relative w-full max-w-md bg-[#FFFDF9] rounded-3xl shadow-2xl border border-stone-200/90 p-6 sm:p-8 space-y-5 z-10 animate-in zoom-in-95 duration-200 overflow-hidden font-sans"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-login-title"
      >
        {/* Top subtle decorative pattern */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-700 via-rose-800 to-amber-700" />

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Mangal Patrika"
            className="h-12 w-auto mx-auto object-contain"
          />

          <div className="inline-block px-3 py-0.5 rounded-full bg-rose-50 border border-rose-200/80 text-rose-900 text-[11px]  font-semibold">
            ✦ Client Login &bull; Wedding Portal ✦
          </div>

          <h2 id="modal-login-title" className="text-xl sm:text-2xl font-bold  text-stone-900 tracking-tight">
            Apne Account Me Login Karein
          </h2>
          <p className="text-xs text-stone-600 font-sans leading-relaxed">
            Apna wedding card, event schedule aur live RSVP headcount manage karein.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        {step === "identifier" ? (
          <form onSubmit={handleSendOtp} noValidate className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                Email ya Mobile Number
              </label>
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${fieldErrors.identifier ? "text-red-500" : "text-stone-400"}`} />
                <input
                  type="text"
                  autoFocus
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                  placeholder="name@gmail.com ya 9826012345"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white focus:outline-none text-stone-800 text-xs sm:text-sm transition ${
                    fieldErrors.identifier
                      ? "border-red-400 focus:ring-2 focus:ring-red-400/30 focus:border-red-500 bg-red-50/20"
                      : "border-stone-200 focus:ring-2 focus:ring-rose-500/30 focus:border-rose-600"
                  }`}
                />
              </div>
              {fieldErrors.identifier && (
                <p className="mt-1 text-[11px] text-red-600 font-medium flex items-center gap-1 animate-in fade-in duration-150">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.identifier}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-rose-700 to-rose-800 hover:from-rose-800 hover:to-rose-900 text-amber-50 font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-xs sm:text-sm mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} noValidate className="space-y-4 text-xs font-sans">
            {testModeHint && (
              <div className="p-2.5 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-amber-700" />
                <span>{testModeHint}</span>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-stone-500 bg-stone-50 px-3 py-2 rounded-xl border border-stone-200">
              <span className="truncate font-medium text-stone-700">{identifier}</span>
              <button
                type="button"
                onClick={() => {
                  setStep("identifier");
                  setOtp("");
                  setError("");
                }}
                className="text-rose-700 font-bold hover:underline ml-2 shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
                Enter OTP
              </label>
              <div className="relative">
                <KeyRound className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${fieldErrors.otp ? "text-red-500" : "text-stone-400"}`} />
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
                  placeholder="Enter 4-digit OTP"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white focus:outline-none text-stone-800 tracking-widest font-bold text-sm transition ${
                    fieldErrors.otp
                      ? "border-red-400 focus:ring-2 focus:ring-red-400/30 focus:border-red-500 bg-red-50/20"
                      : "border-stone-200 focus:ring-2 focus:ring-rose-500/30 focus:border-rose-600"
                  }`}
                />
              </div>
              {fieldErrors.otp && (
                <p className="mt-1 text-[11px] text-red-600 font-medium flex items-center gap-1 animate-in fade-in duration-150">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fieldErrors.otp}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-rose-700 to-rose-800 hover:from-rose-800 hover:to-rose-900 text-amber-50 font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-xs sm:text-sm mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <span>Verify &amp; Login</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Footer links */}
        <div className="pt-2 border-t border-stone-200 text-center space-y-1.5 text-xs text-stone-500">
          <p>
            Naya account banana chahte hain?{" "}
            <Link
              href="/register"
              onClick={onClose}
              className="text-rose-700 font-bold hover:underline"
            >
              Register Workspace
            </Link>
          </p>
          <p className="text-[11px] text-stone-400">
            Super Admin Access:{" "}
            <Link
              href="/admin"
              onClick={onClose}
              className="text-stone-600 hover:underline"
            >
              Super Admin Login (/admin)
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
