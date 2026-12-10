"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Mail,
  User,
  Phone,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { MdShare, MdGroup, MdAutoAwesome } from "react-icons/md";
import LoginModal from "@/components/auth/LoginModal";
import { useAuth } from "@/components/auth/AuthContext";

const HIGHLIGHTS = [
  {
    icon: MdAutoAwesome,
    title: "Free Digital Wedding Card",
    desc: "Create your royal digital wedding invitation for free",
  },
  {
    icon: MdShare,
    title: "1-Click WhatsApp Share",
    desc: "Invite all your relatives and friends in just one click",
  },
  {
    icon: MdGroup,
    title: "Live RSVP & Headcount",
    desc: "Track confirmed guests and headcount in real time",
  },
  {
    icon: MapPin,
    title: "Google Maps GPS Navigation",
    desc: "Help guests reach your venue effortlessly with live maps",
  },
];

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [error, setError] = useState("");
  const { setUser, refreshUser } = useAuth();
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    email?: string;
  }>({});

  const validate = (): boolean => {
    const errs: { name?: string; phone?: string; email?: string } = {};
    const nameTrimmed = name.trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const emailTrimmed = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nameTrimmed) {
      errs.name = "Please enter your full name.";
    } else if (nameTrimmed.length < 3) {
      errs.name = "Name must be at least 3 characters.";
    }

    if (!phoneDigits) {
      errs.phone = "Please enter your WhatsApp mobile number.";
    } else if (phoneDigits.length !== 10) {
      errs.phone = "Please enter a valid 10-digit mobile number.";
    }

    if (!emailTrimmed) {
      errs.email = "Please enter your email address.";
    } else if (!emailRegex.test(emailTrimmed)) {
      errs.email = "Please enter a valid email address (e.g. name@gmail.com).";
    }

    setFieldErrors(errs);
    const firstKey = Object.keys(errs)[0];
    if (firstKey && typeof document !== "undefined") {
      const el = document.querySelector<HTMLElement>(`[data-register-field="${firstKey}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
    }
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.replace(/\D/g, ""),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Registration failed");
      }
      const u = data.user || data.admin;
      if (u) {
        setUser({ id: u.id, name: u.name, email: u.email });
      }
      void refreshUser();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("profile-updated"));
      }
      setSuccess(true);
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = (hasError?: string) =>
    `w-full pl-8 sm:pl-9 pr-3 py-1.5 sm:py-2 rounded-xl border text-stone-800 text-xs sm:text-sm transition-all duration-200 ${
      hasError
        ? "border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-300/40 focus:border-red-500 focus:outline-none"
        : "border-stone-200 bg-stone-50/60 hover:border-amber-400/50 focus:bg-white focus:ring-2 focus:ring-amber-500/20 focus:border-[#7A0E1A] focus:outline-none"
    }`;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full bg-[#FAF7F2] flex flex-col lg:flex-row selection:bg-rose-100 selection:text-rose-900 overflow-x-hidden no-scrollbar font-sans">

      {/* ═════════════════════════════════════════════════════════
          LEFT COLUMN — Royal Wedding Showcase (Full Height)
      ═════════════════════════════════════════════════════════ */}
      <div className="relative w-full lg:w-[48%] xl:w-[45%] h-full shrink-0 flex flex-col justify-between p-5 sm:p-7 lg:p-8 xl:p-10 text-white overflow-hidden bg-[#2D0308]">
        {/* Background Wedding Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-700 hover:scale-105"
          style={{
            backgroundImage: "url('/assets/steps/d6ac1b076954f2df18dbcdc119c7f878.webp')",
          }}
          aria-hidden="true"
        />

        {/* Rich Royal Maroon-Amber Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(160deg, rgba(35,2,6,0.94) 0%, rgba(92,6,18,0.88) 45%, rgba(122,14,26,0.91) 100%)",
          }}
          aria-hidden="true"
        />

        {/* Subtle Damask Pattern */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: "url('/assets/steps/maroon-damask-bg.webp')",
            backgroundSize: "320px 320px",
          }}
          aria-hidden="true"
        />

        {/* Ornate Golden Mandala Flourish */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/steps/Ornate_Golden_Lotus_Mandala-removebg-preview.webp"
          alt=""
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-72 opacity-20 pointer-events-none select-none"
        />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center justify-between shrink-0">
          <Link href="/" className="inline-block transition-transform hover:scale-105">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/uploads/templates/footer-logo.webp"
              alt="Mangal Patrika"
              className="h-8 sm:h-9 w-auto object-contain drop-shadow-[0_2px_12px_rgba(212,163,69,0.5)]"
            />
          </Link>
        </div>

        {/* Middle Headline & Highlights */}
        <div className="relative z-10 my-auto py-3 sm:py-4 space-y-4">
          <div className="space-y-2">
            <h2 className="text-white text-xl sm:text-2xl xl:text-3xl font-semibold leading-tight">
              हर शादी की शुरुआत,
              <br />
              <span className="text-amber-300 font-bold">एक खूबसूरत</span>
              <br />
              निमंत्रण से होती है।
            </h2>
          </div>

          {/* 4 Feature Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-2.5 bg-white/[0.08] hover:bg-white/[0.13] backdrop-blur-md border border-white/15 rounded-xl p-3 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <item.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-amber-100 text-xs font-semibold leading-snug">{item.title}</p>
                  <p className="text-white/75 text-[10px] leading-snug mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════
          RIGHT COLUMN — Centered Register Form Canvas (Zero Scroll)
      ═════════════════════════════════════════════════════════ */}
      <div className="relative w-full lg:w-[52%] xl:w-[55%] h-full flex flex-col justify-between items-center bg-[#FFFDFB] no-scrollbar overflow-hidden">

        {/* Subtle Ambient Radial Glows */}
        <div
          className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-25 pointer-events-none"
          style={{ background: "radial-gradient(circle, #FCDDB0 0%, transparent 70%)" }}
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full opacity-15 pointer-events-none"
          style={{ background: "radial-gradient(circle, #FDA4AF 0%, transparent 70%)" }}
          aria-hidden="true"
        />

        {/* ── TOP COMPACT NAV BAR ── */}
        <header className="relative z-10 w-full px-5 sm:px-8 lg:px-10 py-2 sm:py-3 flex items-center justify-between shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-stone-600 hover:text-stone-900 text-xs font-medium transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
            <span>Home Page</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-stone-500">Already have an account?</span>
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="text-xs font-semibold px-3 py-1 rounded-full border border-amber-500/40 bg-white hover:bg-amber-50/50 text-[#7A0E1A] shadow-xs transition-all cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </header>

        {/* ── CENTER REGISTRATION FORM AREA (Centered Horizontally & Vertically) ── */}
        <main className="relative z-10 flex-1 flex flex-col justify-center items-center px-5 sm:px-8 lg:px-10 py-1 my-auto w-full">
          <div className="w-full max-w-[430px] mx-auto">

            {/* Form Header */}
            <div className="mb-4 text-center">
              <h1 className="font-sans text-xl sm:text-2xl font-bold text-[#720E16] tracking-tight leading-tight">
                Create Your Free Account
              </h1>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mb-2 p-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Banner */}
            {success && (
              <div className="mb-2 p-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                <span>Account created! Redirecting to your dashboard...</span>
              </div>
            )}

            {/* Registration Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-2 sm:space-y-2.5">

              {/* Name Field */}
              <div>
                <label className="block text-[10.5px] font-bold text-stone-700 uppercase tracking-wider mb-0.5">
                  Full Name <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User
                    className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                      fieldErrors.name ? "text-red-400" : "text-stone-400"
                    }`}
                  />
                  <input
                    type="text"
                    data-register-field="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="e.g. Rahul Sharma"
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={inputClass(fieldErrors.name)}
                    autoFocus
                  />
                </div>
                {fieldErrors.name && (
                  <p className="mt-0.5 text-[10px] text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* WhatsApp Field */}
              <div>
                <label className="block text-[10.5px] font-bold text-stone-700 uppercase tracking-wider mb-0.5">
                  WhatsApp Mobile Number <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                      fieldErrors.phone ? "text-red-400" : "text-stone-400"
                    }`}
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    data-register-field="phone"
                    value={phone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setPhone(digitsOnly);
                      if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="e.g. 9826012345"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className={inputClass(fieldErrors.phone)}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-0.5 text-[10px] text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.phone}
                  </p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <label className="block text-[10.5px] font-bold text-stone-700 uppercase tracking-wider mb-0.5">
                  Email Address <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                      fieldErrors.email ? "text-red-400" : "text-stone-400"
                    }`}
                  />
                  <input
                    type="email"
                    data-register-field="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="name@gmail.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={inputClass(fieldErrors.email)}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-0.5 text-[10px] text-red-500 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {/* Submit CTA Button */}
              <button
                type="submit"
                disabled={loading || success}
                className="w-full mt-1.5 py-2 sm:py-2.5 bg-gradient-to-r from-[#7A0E1A] via-[#9B1627] to-[#5C0612] hover:from-[#5C0612] hover:to-[#3D0208] text-amber-50 font-bold rounded-xl shadow-[0_8px_20px_-4px_rgba(155,22,39,0.35)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 text-xs sm:text-sm active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-200" />
                    <span>Creating Account...</span>
                  </>
                ) : success ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Account Ready! Redirecting...</span>
                  </>
                ) : (
                  <>
                    <span>Create Free Account &amp; Start</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
                  </>
                )}
              </button>
            </form>

            {/* Sign In Prompt */}
            <p className="mt-2.5 text-center text-xs text-stone-600">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="text-[#7A0E1A] font-bold hover:underline cursor-pointer ml-0.5"
              >
                Sign In →
              </button>
            </p>

            {/* Terms & Privacy micro-text */}
            <p className="mt-1 text-center text-[10px] text-stone-400 leading-tight">
              By registering, you agree to our{" "}
              <Link href="/terms" className="underline hover:text-stone-600">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-stone-600">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </main>
      </div>

      {/* Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        redirectAfterLogin="/dashboard"
      />
    </div>
  );
}
