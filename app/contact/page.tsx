"use client";

import { useState, useEffect } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  CheckCircle2,
  Send,
  Loader2,
  MessageCircle,
  AlertCircle,
} from "lucide-react";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";

interface SiteSettings {
  contactPhone?: string;
  contactEmail?: string;
  contactAddress?: string;
  contactWhatsapp?: string;
  workingHours?: string;
  businessName?: string;
}

interface FormErrors {
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
}

export default function ContactPage() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("couple");
  const [eventDate, setEventDate] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    fetch("/api/public/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setSettings(data.settings);
        }
      })
      .catch((err) => console.error("Error fetching settings:", err));
  }, []);

  const brandName = settings?.businessName || "Mangal Patrika";
  const contactPhone = settings?.contactPhone || "";
  const contactEmail = settings?.contactEmail || "";
  const contactAddress = settings?.contactAddress || "";
  const contactWhatsapp = settings?.contactWhatsapp || "";
  const workingHours = settings?.workingHours || "";

  const validate = (): boolean => {
    const errs: FormErrors = {};

    // Name validation
    if (!name.trim()) {
      errs.name = "Please enter your name";
    } else if (name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters";
    }

    // Phone validation
    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (!phone.trim()) {
      errs.phone = "Please enter your mobile / WhatsApp number";
    } else if (!/^\+?[0-9]{10,14}$/.test(cleanPhone)) {
      errs.phone = "Please enter a valid 10-digit mobile number";
    }

    // Email validation (optional field, but if entered, must be valid email format)
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address (e.g. amit@example.com)";
    }

    // Message validation
    if (!message.trim()) {
      errs.message = "Please enter your message or question";
    } else if (message.trim().length < 5) {
      errs.message = "Message must be at least 5 characters";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          role,
          eventDate: eventDate.trim(),
          message: message.trim(),
          honeypot,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSubmitted(true);
        setErrors({});
      } else {
        setErrorMsg(data.error || "Unable to send message. Please try again or message via WhatsApp.");
      }
    } catch {
      setErrorMsg("Network error occurred. Please reach out to us via WhatsApp directly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-stone-900 font-sans flex flex-col justify-between selection:bg-rose-200 selection:text-rose-950">
      <PublicHeader />

      <main className="flex-1">
        {/* HERO BANNER */}
        <section
          className="relative overflow-hidden py-14 sm:py-20 px-6 sm:px-8 bg-[#4A060C] text-[#FFF8EA] border-b border-[#D6A64B]/30"
          style={{
            backgroundImage: "url('/assets/bg/royal-maroon-bg.webp')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          }}
        >
          {/* Left-heavy Royal Maroon Gradient Scrim for Crisp Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#42040A]/92 via-[#5A0A10]/80 to-[#42040A]/55 lg:via-[#5A0A10]/70 lg:to-transparent pointer-events-none" />

          {/* Left Corner Mandala Accent */}
          <div className="absolute top-0 left-0 w-36 sm:w-48 lg:w-56 h-auto pointer-events-none opacity-35 select-none hidden sm:block rotate-180">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/corner-mandal.webp" alt="" className="w-full h-auto object-contain" />
          </div>

          <div className="max-w-6xl mx-auto relative z-10">
            <div className="max-w-xl text-left space-y-4">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#FFF8EA]">
                Contact Us &amp;{" "}
                <span className="bg-gradient-to-b from-[#F3C96F] to-[#C98F32] bg-clip-text text-transparent">
                  Get Support
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[#FFF3DA]/90 leading-relaxed">
                Need help choosing an invitation card design, adding a custom Sanskrit shloka, or have any technical questions?
                Our team is available on WhatsApp, phone, and email to assist you.
              </p>
            </div>
          </div>
        </section>

        {/* MAIN CONTENT */}
        <section className="py-12 sm:py-16 px-4 sm:px-8 bg-gradient-to-b from-[#FAF5EC] via-[#FDFBF7] to-[#FAF5EC]">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT CONTACT INFO CARDS */}
            <div className="lg:col-span-5 space-y-5">
              {/* Royal Contact Info Card */}
              <div className="rounded-3xl bg-[#FFFDF9] border border-[#D6A64B]/35 shadow-sm overflow-hidden">
                <div className="bg-gradient-to-br from-[#720E16] via-[#5A0A10] to-[#42050A] px-6 py-5 border-b-2 border-[#D6A64B]/45">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#F3C96F]">
                    Contact Information
                  </span>
                  <h2 className="text-xl font-bold text-[#FFF8EA] mt-0.5">
                    Get in Touch
                  </h2>
                  <p className="text-xs text-[#FFF3DA]/80 mt-1">
                    Reach out to our team for design, customization, or order support.
                  </p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF4EB] border border-[#D6A64B]/35 text-[#720E16] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#720E16]/80 uppercase tracking-wider">
                        Direct Call
                      </div>
                      {contactPhone ? (
                        <a
                          href={`tel:${contactPhone}`}
                          className="text-sm font-semibold text-stone-900 hover:text-[#720E16] transition-colors block mt-0.5"
                        >
                          {contactPhone}
                        </a>
                      ) : (
                        <span className="text-sm text-stone-500 block mt-0.5">Available via inquiry</span>
                      )}
                      <p className="text-xs text-stone-500 mt-0.5">Mon - Sat (10:00 AM - 7:00 PM IST)</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 pt-4 border-t border-[#EFE5D6]">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF4EB] border border-[#D6A64B]/35 text-[#720E16] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#720E16]/80 uppercase tracking-wider">
                        Email Inquiry
                      </div>
                      {contactEmail ? (
                        <a
                          href={`mailto:${contactEmail}`}
                          className="text-sm font-semibold text-stone-900 hover:text-[#720E16] transition-colors break-all block mt-0.5"
                        >
                          {contactEmail}
                        </a>
                      ) : (
                        <span className="text-sm text-stone-500 block mt-0.5">Available via form</span>
                      )}
                      <p className="text-xs text-stone-500 mt-0.5">Email replies within 24 hours</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 pt-4 border-t border-[#EFE5D6]">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF4EB] border border-[#D6A64B]/35 text-[#720E16] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#720E16]/80 uppercase tracking-wider">
                        Office Hours
                      </div>
                      <div className="text-sm font-semibold text-stone-900 mt-0.5">
                        {workingHours || "10:00 AM - 7:00 PM IST"}
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">Sunday: WhatsApp emergency assistance only</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 pt-4 border-t border-[#EFE5D6]">
                    <div className="w-10 h-10 rounded-xl bg-[#FAF4EB] border border-[#D6A64B]/35 text-[#720E16] flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#720E16]/80 uppercase tracking-wider">
                        Registered Office
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed mt-0.5">
                        {contactAddress || "Indore, Madhya Pradesh, India"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick WhatsApp Support Card */}
              {contactWhatsapp && (
                <div className="rounded-2xl bg-[#FFFDF9] border border-[#D6A64B]/35 p-5 shadow-xs flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stone-900">Instant WhatsApp Support</p>
                      <p className="text-xs text-stone-500 truncate">Quick replies for urgent inquiries</p>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/${contactWhatsapp.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-bold shadow-xs transition"
                  >
                    Chat Now
                  </a>
                </div>
              )}
            </div>

            {/* RIGHT: CONTACT FORM */}
            <div className="lg:col-span-7">
              <div className="bg-[#FFFDF9] p-6 sm:p-10 rounded-3xl border border-[#D6A64B]/35 shadow-md relative">
                {submitted ? (
                  <div className="text-center py-14 px-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold text-[#720E16] mb-2">Message Received!</h3>
                    <p className="text-stone-600 text-sm max-w-md mx-auto mb-6 leading-relaxed">
                      Thank you for reaching out to {brandName}. Your message has been saved securely and our team will get back to you shortly.
                    </p>
                    <button
                      onClick={() => {
                        setSubmitted(false);
                        setName("");
                        setPhone("");
                        setEmail("");
                        setMessage("");
                        setErrors({});
                      }}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-[#FFF3DA] text-xs font-bold shadow-sm transition cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-5">
                    <div className="pb-4 border-b border-[#EFE5D6]">
                      <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C98F32]">
                        Inquiry Form
                      </span>
                      <h2 className="text-2xl font-bold text-[#720E16] mt-0.5">Send Us a Message</h2>
                      <p className="text-xs text-stone-500 mt-1">
                        Fill out the form below and our wedding coordination team will reach out to you directly.
                      </p>
                    </div>

                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {/* Honeypot field (hidden from real users) */}
                    <div className="hidden" aria-hidden="true">
                      <input
                        type="text"
                        name="hp_field"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                        tabIndex={-1}
                        autoComplete="off"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">
                          Your Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                          }}
                          placeholder="e.g. Amit Sharma"
                          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 transition ${
                            errors.name
                              ? "border-rose-500 bg-rose-50/20 focus:ring-rose-500/20 focus:border-rose-600"
                              : "border-[#E2D4C0] focus:ring-[#720E16]/15 focus:border-[#720E16]"
                          }`}
                        />
                        {errors.name && (
                          <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.name}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">
                          Phone / WhatsApp Number <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          placeholder="+91 98765 43210"
                          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 transition ${
                            errors.phone
                              ? "border-rose-500 bg-rose-50/20 focus:ring-rose-500/20 focus:border-rose-600"
                              : "border-[#E2D4C0] focus:ring-[#720E16]/15 focus:border-[#720E16]"
                          }`}
                        />
                        {errors.phone && (
                          <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.phone}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">Email Address</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                          }}
                          placeholder="amit@example.com (Optional)"
                          className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 transition ${
                            errors.email
                              ? "border-rose-500 bg-rose-50/20 focus:ring-rose-500/20 focus:border-rose-600"
                              : "border-[#E2D4C0] focus:ring-[#720E16]/15 focus:border-[#720E16]"
                          }`}
                        />
                        {errors.email && (
                          <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.email}</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-700 mb-1.5">Your Role</label>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-[#E2D4C0] text-sm focus:outline-none focus:ring-2 focus:ring-[#720E16]/15 focus:border-[#720E16] bg-white transition"
                        >
                          <option value="couple">Bride or Groom</option>
                          <option value="family">Family Member (Parents / Family)</option>
                          <option value="planner">Wedding Planner / Event Manager</option>
                          <option value="vendor">Card Printer / Photographer</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1.5">
                        Expected Event Date
                      </label>
                      <input
                        type="text"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                        placeholder="e.g. 24 December 2026"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E2D4C0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#720E16]/15 focus:border-[#720E16] transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1.5">
                        Your Message or Question <span className="text-rose-600">*</span>
                      </label>
                      <textarea
                        rows={4}
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                        }}
                        placeholder="Tell us what kind of card design you need, any custom Sanskrit shloka, or specific requirements..."
                        className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm focus:outline-none focus:ring-2 transition ${
                          errors.message
                            ? "border-rose-500 bg-rose-50/20 focus:ring-rose-500/20 focus:border-rose-600"
                            : "border-[#E2D4C0] focus:ring-[#720E16]/15 focus:border-[#720E16]"
                        }`}
                      />
                      {errors.message && (
                        <p className="text-[11px] text-rose-600 mt-1.5 flex items-center gap-1 font-medium">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{errors.message}</span>
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-[#FFF3DA] font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Sending Message...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          Send Message
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-stone-400 text-center">
                      Your data is 100% secure. We never send spam.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
