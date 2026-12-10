"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Mail,
  ArrowRight,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import OtpInputBoxes from "@/components/auth/OtpInputBoxes";
import { useAuth } from "@/components/auth/AuthContext";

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
  const { setUser, refreshUser } = useAuth();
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

    if (!val) {
      errs.identifier = "Please enter your email address.";
    } else if (!isEmail) {
      errs.identifier = "Please enter a valid email address (e.g. name@gmail.com).";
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
        throw new Error(data.error || "Failed to send OTP. Please try again.");
      }
      setTestModeHint(data.message || "OTP has been sent to your email.");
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

    const cleanOtp = otp.replace(/\D/g, "");
    if (cleanOtp.length !== 4) {
      setFieldErrors({ otp: "Please enter the 4-digit OTP." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ identifier: identifier.trim(), otp: otp.trim() }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "OTP verification failed.");
      }

      const u = data.user || data.admin;
      if (u) {
        setUser({ id: u.id, name: u.name, email: u.email });
      }
      void refreshUser();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("profile-updated"));
      }

      if (onSuccess && u) {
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
        <div className="text-center space-y-2 pt-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/uploads/templates/header-logo.webp"
            alt="Mangal Patrika"
            className="h-12 w-auto mx-auto object-contain"
          />

          <h2 id="modal-login-title" className="font-sans text-xl sm:text-2xl font-bold tracking-tight text-[#720E16]">
            Sign In to Your Account
          </h2>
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
          <form onSubmit={handleSendOtp} noValidate className="space-y-4 text-xs">
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${fieldErrors.identifier ? "text-red-500" : "text-stone-400"}`} />
                <input
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (fieldErrors.identifier) {
                      setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                    }
                  }}
                  placeholder="name@gmail.com"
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
          <form onSubmit={handleVerifyOtp} noValidate className="space-y-4 text-xs">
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
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                Enter 4-Digit OTP
              </label>
              <OtpInputBoxes
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (fieldErrors.otp) {
                    setFieldErrors((prev) => ({ ...prev, otp: undefined }));
                  }
                }}
                hasError={Boolean(fieldErrors.otp)}
                variant="light"
              />
              {fieldErrors.otp && (
                <p className="mt-1.5 text-[11px] text-red-600 font-medium flex items-center gap-1 animate-in fade-in duration-150">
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
        <div className="pt-3 border-t border-stone-200 text-center text-xs text-stone-500">
          <p>
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              onClick={onClose}
              className="text-rose-700 font-semibold hover:underline"
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
