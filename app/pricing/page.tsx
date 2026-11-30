"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Check,
  Sparkles,
  ShieldCheck,
  Zap,
  Globe,
  Music,
  FileText,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  MapPin,
  Clock,
  Edit3,
  Users,
  Eye,
  HelpCircle,
} from "lucide-react";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";

export default function PricingPage() {
  // Pay-Per-Template format categories (Not package bundles!)
  const templateFormats = [
    {
      id: "pdf",
      name: "Digital PDF Patrika",
      formatBadge: "WhatsApp PDF Card",
      price: "â‚¹199",
      priceSubtitle: "Starting from â‚¹199 â€¢ One-Time Pay",
      desc: "Chhoti sagai, griha pravesh ya WhatsApp forward ke liye simple, fast, lightweight printable digital patrika.",
      badge: "Quick & Simple",
      badgeColor: "bg-stone-100 text-stone-700 border-stone-200",
      features: [
        "High-Resolution Print-Ready PDF File",
        "Up to 3 Ceremonies (Sangeet, Vivah, Reception)",
        "Traditional Shlok, Ganesh Vandana & Family Names",
        "Lightweight (<2MB) â€” WhatsApp Forward Friendly",
        "Download & Share Instantly with All Contacts",
        "Zero Renewal â€¢ Lifetime Usable File",
      ],
      cta: "PDF Templates Dekhein",
      ctaHref: "/templates?format=pdf",
      ctaClass: "bg-stone-900 hover:bg-stone-800 text-white shadow-xs",
      highlight: false,
    },
    {
      id: "royal-website",
      name: "Royal Interactive Website",
      formatBadge: "Mobile-First Web Invite",
      price: "â‚¹399 - â‚¹599",
      priceSubtitle: "One-Time Payment â€¢ 1 Year Live Hosting",
      desc: "Sabse lokpriya interactive wedding website â€” multi-screen ceremonies, background shehnai player aur live RSVP headcount tracker.",
      badge: "â­ 92% Parivar Isko Chunte Hain",
      badgeColor: "bg-amber-100 text-amber-900 border-amber-300 font-bold",
      features: [
        "Royal Card Slider (Multi-screen interactive swipe ceremonies)",
        "1-Click Direct Google Maps GPS Navigation for Guests",
        "Background Shehnai / Traditional Music Player Included",
        "Live RSVP Guest Headcount Tracker (Plate count bachegi)",
        "Couple Pre-Wedding Photo Gallery & Love Story Timeline",
        "VIP Personalized Guest Names ('Honoured: Sharma Ji')",
        "Unlimited Free Live Edits (Date, Muhurat ya Venue)",
        "1 Full Year Active Cloud Hosting (No Recurring Bills)",
      ],
      cta: "Interactive Templates Dekhein",
      ctaHref: "/templates?format=website",
      ctaClass:
        "bg-gradient-to-r from-rose-700 via-rose-800 to-amber-900 hover:from-rose-800 hover:to-amber-950 text-amber-100 shadow-md border border-amber-400/40",
      highlight: true,
    },
    {
      id: "bespoke-vip",
      name: "Maharaja Bespoke / Assisted Setup",
      formatBadge: "VIP Done-For-You",
      price: "â‚¹999",
      priceSubtitle: "VIP Concierge â€¢ 2 Years Live Hosting",
      desc: "Aapke physical printed card ka exact digital clone + hamare dedicated designer ka same-day VIP setup support.",
      badge: "Includes Dedicated Designer",
      badgeColor: "bg-purple-100 text-purple-900 border-purple-300",
      features: [
        "Sabhi Royal Interactive Website Features Included",
        "Dedicated Designer Assistance (Same-day setup)",
        "Physical Printed Card ka Exact Digital Clone / Replica",
        "Custom Audio/Video Integration & Family Tree",
        "Customized WhatsApp Invite Text & Direct Link Formatting",
        "Priority WhatsApp VIP Concierge Support",
        "2 Full Years Active Cloud Hosting Validity",
      ],
      cta: "Bespoke Themes Dekhein",
      ctaHref: "/templates?category=wedding",
      ctaClass: "bg-stone-900 hover:bg-stone-800 text-white shadow-xs",
      highlight: false,
    },
  ];

  // How Pay-Per-Template Works
  const steps = [
    {
      step: "01",
      title: "Template Pasand Karein",
      desc: "Catalog me se apni pasand ka design chunein. Har template ka price saaf-saaf likha hai â€” koi hidden cost nahi.",
      icon: Eye,
    },
    {
      step: "02",
      title: "Live Preview & Details Bharein",
      desc: "Var-vadhu ka naam, shubh muhurat, venue Google Map aur photos dalein. Apne phone par live preview check karein.",
      icon: Edit3,
    },
    {
      step: "03",
      title: "One-Time Pay & WhatsApp Par Bhejein",
      desc: "Sirf usi template ka ek-baar payment karein. Instant link generate hoga jise aap sabhi rishtedaaron ko share kar sakte hain.",
      icon: Zap,
    },
  ];

  // Universal features included in every template
  const universalFeatures = [
    {
      icon: ShieldCheck,
      title: "One-Time Fixed Payment",
      desc: "Zero subscription, koi monthly auto-debit nahi. Sirf chune hue template ka ek baar payment.",
    },
    {
      icon: Smartphone,
      title: "1-Click WhatsApp Ready",
      desc: "Khandan aur doston ko WhatsApp par direct interactive link bhejein, rich preview ke sath.",
    },
    {
      icon: MapPin,
      title: "Live Google Maps GPS",
      desc: "Mehmaan venue ka rasta bhatke bina 1-click turn-by-turn navigation se aasaani se pahunchenge.",
    },
    {
      icon: Edit3,
      title: "Unlimited Free Live Edits",
      desc: "Shaadi ki date, muhurat ya venue aage-peeche hua? Kabhi bhi dashboard me bina extra charge ke update karein.",
    },
    {
      icon: Users,
      title: "Live RSVP Guest Headcount",
      desc: "Kaun aa raha hai aur kaun nahi, real-time plate count se catering ka hazaron rupaye bachega.",
    },
    {
      icon: Clock,
      title: "1 Full Year Active Hosting",
      desc: "Shaadi ke baad bhi aapka digital link active rahega taaki rishtedaar photos aur yaadein dekh sakein.",
    },
  ];

  const addOns = [
    {
      icon: Globe,
      name: "Custom Couple Domain",
      price: "â‚¹499",
      desc: "Aapka apna personal link jaise rahulwedsneha.in seedha browser me khulega.",
    },
    {
      icon: Music,
      name: "Custom Song / Audio Track",
      price: "â‚¹99",
      desc: "Aapka manpasand Bollywood ya Vedic Shehnai song background me bajega.",
    },
    {
      icon: Sparkles,
      name: "Remove Mangal Patrika Watermark",
      price: "â‚¹199",
      desc: "Footer se 'Powered by Mangal Patrika' watermark completely gayab ho jayega.",
    },
    {
      icon: FileText,
      name: "Printable High-Res PDF Patrika",
      price: "â‚¹149",
      desc: "Usi website design ka printable PDF format WhatsApp forward aur print ke liye.",
    },
  ];

  const initialFaqs = [
    {
      q: "Kya mujhe koi monthly ya yearly subscription lena hoga?",
      a: "Bilkul NAHI! Mangal Patrika 100% Pay-Per-Template model par kaam karta hai. Na koi recurring subscription hai, na koi hidden charges. Jo template aap choose karenge, sirf usi ka ek-baar payment karna hota hai.",
    },
    {
      q: "Kya main sirf ek (single) template khareed sakta hoon?",
      a: "Haan, bilkul! Hamara system single-event / single-template ke liye hi banaya gaya hai. Koi package ya multiple template khareedne ki bilkul zaroorat nahi hai. Aap ek template lijiye aur maze se use kijiye.",
    },
    {
      q: "Template ka daam (price) kitna hota hai?",
      a: "Har template ka price uske format ke anusaar transparent hai â€” Digital PDF cards â‚¹199 se shuru hote hain, aur Interactive Royal Websites â‚¹399 se â‚¹599 ke beech aate hain. Jo template pasand aaye, wahi daam lagega.",
    },
    {
      q: "Agar shaadi ki date, muhurat ya venue badal jaye to kya dobara khareedna padega?",
      a: "Nahi! Ek baar template lene ke baad aap apne dashboard me login karke kabhi bhi date, muhurat ya Google Maps link bilkul FREE me jitni baar chahein edit kar sakte hain.",
    },
    {
      q: "Payment ke kya sadhan (options) uplabdh hain?",
      a: "Aap UPI (Google Pay, PhonePe, Paytm, BHIM), QR Code, Sabhi Debit/Credit Cards ya Net Banking ke zariye payment kar sakte hain. Payment hote hi aapka card turant active ho jata hai.",
    },
    {
      q: "Card ka link kitne samay tak live rahega?",
      a: "Aapka card kam se kam 1 saal tak live rehta hai taaki shaadi ke baad bhi rishtedaar photos, yaadein aur shubhkaamnayein dekh sakein. Iske baad bhi renew karne ka koi dabav nahi hota.",
    },
  ];

  const [faqs, setFaqs] = useState<{ q: string; a: string }[]>(initialFaqs);

  useEffect(() => {
    async function loadFaqs() {
      try {
        const res = await fetch("/api/public/faqs?category=pricing");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.faqs) && data.faqs.length > 0) {
            setFaqs(
              data.faqs.map((f: { question: string; answer: string }) => ({
                q: f.question,
                a: f.answer,
              }))
            );
          }
        }
      } catch {
        // Keep initialFaqs
      }
    }
    loadFaqs();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-stone-900 font-sans flex flex-col justify-between selection:bg-[#720E16]/15 selection:text-[#720E16]">
      <PublicHeader />

      <main className="flex-1">
        {/* =================================================================== */}
        {/* 1. HERO SECTION (DARK ROYAL MAROON)                                 */}
        {/* =================================================================== */}
        <section
          className="relative overflow-hidden py-16 sm:py-20 px-4 sm:px-8 bg-[#5A0A10] text-[#FFF8EA]"
          style={{
            backgroundImage: "url('/assets/steps/bg-textured.png')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-[#4A050A]/80 via-[#5A0A10]/65 to-[#4A050A]/85 pointer-events-none" />

          <div className="max-w-4xl mx-auto text-center space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#42050A]/80 border border-[#D6A64B]/45 text-[#EBB95E] text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-[#EBB95E]" />
              <span>100% Pay-Per-Template &bull; Zero Subscription</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#FFF8EA] tracking-tight leading-[1.18]">
              Koi Package Nahi, Koi Monthly Fee Nahi â€”{" "}
              <span className="text-[#EBB95E] block mt-2">
                Sirf Pasand Aaye Uska Pay Karein
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#FFF3DA]/90 leading-relaxed max-w-2xl mx-auto">
              Mangal Patrika par koi bundle lene ki majboori nahi hai. Har invitation template ka ek saaf one-time rate hai. Pasand karein, customize karein aur WhatsApp par bhejein.
            </p>

            {/* Trust Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-xs font-semibold text-[#FFF8EA]">
              <span className="inline-flex items-center gap-1.5 bg-[#42050A]/80 px-3.5 py-1.5 rounded-full border border-[#D6A64B]/35">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Pay Only For 1 Template
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#42050A]/80 px-3.5 py-1.5 rounded-full border border-[#D6A64B]/35">
                <Zap className="w-3.5 h-3.5 text-[#EBB95E]" /> 1-Click WhatsApp Ready
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#42050A]/80 px-3.5 py-1.5 rounded-full border border-[#D6A64B]/35">
                <Edit3 className="w-3.5 h-3.5 text-[#EBB95E]" /> Free Live Edits
              </span>
              <span className="inline-flex items-center gap-1.5 bg-[#42050A]/80 px-3.5 py-1.5 rounded-full border border-[#D6A64B]/35">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Secure UPI &amp; Cards
              </span>
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 2. TEMPLATE FORMATS & PRICE BREAKDOWN (LIGHT CREAM)                 */}
        {/* =================================================================== */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
          <div className="text-center space-y-2.5 mb-12">
            <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
              Format Ke Hisaab Se Transparent Pricing
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#720E16]">
              Pick Your Template Format
            </h2>
            <p className="text-sm text-stone-700 max-w-xl mx-auto">
              Aapko jo design pasand aaye sirf usi ka one-time rate dena hai. Koi package ya credit system nahi hai.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
            {templateFormats.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-3xl p-7 sm:p-8 border transition-all duration-300 flex flex-col justify-between ${
                  plan.highlight
                    ? "bg-[#5A0A10] text-[#FFF8EA] border-[#D6A64B] ring-2 ring-[#D6A64B]/35 shadow-xl relative"
                    : "bg-[#FFFDF9] text-stone-900 border-[#D6A64B]/30 shadow-xs hover:border-[#D6A64B]/60"
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold px-3 py-1 rounded-full border ${
                        plan.highlight
                          ? "bg-[#D6A64B]/20 text-[#EBB95E] border-[#D6A64B]/45"
                          : "bg-[#FAF4EB] text-[#720E16] border-[#D6A64B]/35"
                      }`}
                    >
                      {plan.badge}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        plan.highlight ? "text-[#FFF3DA]/75" : "text-stone-600"
                      }`}
                    >
                      {plan.formatBadge}
                    </span>
                  </div>

                  <div>
                    <h3
                      className={`text-2xl font-bold ${
                        plan.highlight ? "text-[#FFF8EA]" : "text-[#720E16]"
                      }`}
                    >
                      {plan.name}
                    </h3>
                    <p
                      className={`text-xs sm:text-[13px] mt-1.5 leading-relaxed ${
                        plan.highlight ? "text-[#FFF3DA]/85" : "text-stone-700"
                      }`}
                    >
                      {plan.desc}
                    </p>
                  </div>

                  <div
                    className={`pt-3 border-t ${
                      plan.highlight ? "border-[#D6A64B]/25" : "border-[#D6A64B]/20"
                    }`}
                  >
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-3xl sm:text-4xl font-bold tracking-tight ${
                          plan.highlight ? "text-[#EBB95E]" : "text-[#720E16]"
                        }`}
                      >
                        {plan.price}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          plan.highlight ? "text-[#FFF3DA]/75" : "text-stone-600"
                        }`}
                      >
                        / per template
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold block mt-1 ${
                        plan.highlight ? "text-emerald-300" : "text-emerald-700"
                      }`}
                    >
                      {plan.priceSubtitle}
                    </span>
                  </div>

                  {/* Features List */}
                  <div
                    className={`space-y-2.5 pt-3 border-t text-xs sm:text-[13px] ${
                      plan.highlight
                        ? "border-[#D6A64B]/25 text-[#FFF3DA]/90"
                        : "border-[#D6A64B]/20 text-stone-700"
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider block mb-1 ${
                        plan.highlight ? "text-[#EBB95E]/80" : "text-stone-500"
                      }`}
                    >
                      Is Template Me Shamil:
                    </span>
                    {plan.features.map((feat, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.highlight ? "text-[#EBB95E]" : "text-emerald-600"
                          }`}
                        />
                        <span className="leading-snug">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-7">
                  <Link
                    href={plan.ctaHref}
                    className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm text-center block transition ${
                      plan.highlight
                        ? "bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] shadow-md"
                        : "bg-[#720E16] hover:bg-[#5A0910] text-[#FFF3DA]"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/templates"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#720E16] hover:bg-[#F3E6D3] bg-[#FFFDF9] px-6 py-3 rounded-full border border-[#D6A64B]/45 transition shadow-2xs"
            >
              <span>Sabhi Live Templates &amp; Unke Rates Gallery Me Dekhein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 3. HOW PAY-PER-TEMPLATE WORKS (DARK ROYAL MAROON)                   */}
        {/* =================================================================== */}
        <section className="bg-[#5A0A10] text-[#FFF8EA] py-16 px-4 sm:px-8 border-y border-[#D6A64B]/25">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-2 mb-10">
              <span className="text-xs uppercase tracking-[0.22em] text-[#EBB95E] font-bold">
                Aasaan &amp; Transparent Niyam
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#FFF8EA]">
                Kaise Kaam Karta Hai Pay-Per-Template Model?
              </h2>
              <p className="text-xs sm:text-sm text-[#FFF3DA]/85 max-w-lg mx-auto">
                Bina kisi subscription ya bundle pack ke, sirf 3 aasaan steps me apna card live karein:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {steps.map((st, i) => {
                const StepIcon = st.icon;
                return (
                  <div
                    key={i}
                    className="bg-[#42050A]/90 rounded-2xl p-6 sm:p-7 border border-[#D6A64B]/30 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="w-11 h-11 rounded-xl bg-[#D6A64B]/15 border border-[#D6A64B]/35 flex items-center justify-center">
                          <StepIcon className="w-5 h-5 text-[#EBB95E]" />
                        </div>
                        <span className="text-2xl font-bold text-[#D6A64B]/40">
                          {st.step}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-[#FFF8EA]">
                          {st.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#FFF3DA]/85 mt-2 leading-relaxed">
                          {st.desc}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#D6A64B]/20 flex items-center gap-1.5 text-xs font-semibold text-[#EBB95E]">
                      <span>Zero commitment</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 4. UNIVERSAL INCLUSIONS & COMPARISON (LIGHT CREAM)                  */}
        {/* =================================================================== */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-16 space-y-14">
          {/* Universal Inclusions */}
          <div className="bg-[#FFFDF9] rounded-3xl p-7 sm:p-10 border border-[#D6A64B]/30 shadow-xs">
            <div className="text-center space-y-2 mb-10">
              <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
                Sabhi Templates Par Lagu
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#720E16]">
                Har Ek Template Ke Sath Yeh Sabkuch Included Hai
              </h2>
              <p className="text-xs sm:text-sm text-stone-700 max-w-lg mx-auto">
                Chahe aap â‚¹199 ka card lein ya â‚¹599 ka interactive slider â€” yeh standard suvidhayein har customer ko milti hain:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {universalFeatures.map((item, idx) => {
                const ItemIcon = item.icon;
                return (
                  <div
                    key={idx}
                    className="bg-[#FAF6EE] p-5 rounded-2xl border border-[#D6A64B]/25 space-y-2"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#720E16] text-[#EBB95E] flex items-center justify-center">
                      <ItemIcon className="w-4 h-4" />
                    </div>
                    <h4 className="text-sm font-bold text-stone-900">{item.title}</h4>
                    <p className="text-xs text-stone-700 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comparison Table */}
          <div className="bg-[#FFFDF9] rounded-3xl p-7 sm:p-10 border border-[#D6A64B]/30 shadow-xs">
            <div className="text-center space-y-2 mb-8">
              <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
                Asli Bachat &bull; Asli Suvidha
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#720E16]">
                Pay-Per-Template Model Kyun Hai Sabse Kifayati?
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#D6A64B]/30 text-stone-700">
                    <th className="py-3.5 px-4 font-bold">Suvidha (Features)</th>
                    <th className="py-3.5 px-4 font-bold text-[#FFF8EA] bg-[#720E16] rounded-t-xl">
                      Mangal Patrika (Pay-Per-Template)
                    </th>
                    <th className="py-3.5 px-4 font-bold text-stone-700">
                      Physical Paper Printing
                    </th>
                    <th className="py-3.5 px-4 font-bold text-stone-700">
                      SaaS / Subscription Apps
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-stone-800">
                  <tr>
                    <td className="py-3.5 px-4 font-semibold">Payment Model</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-bold bg-[#FAF4EB]">
                      One-Time Single Template Pay
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">Bulk Cards Printing Cost</td>
                    <td className="py-3.5 px-4 text-rose-700 font-medium">Monthly Auto-Debit</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold">Estimated Kharcha</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-bold bg-[#FAF4EB]">
                      Sirf â‚¹199 - â‚¹599
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">â‚¹15,000 - â‚¹50,000+</td>
                    <td className="py-3.5 px-4 text-stone-600">â‚¹1,500 - â‚¹4,000/saal</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold">Date / Venue Badalne Par</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-bold bg-[#FAF4EB]">
                      Free Live Edit (Turant update)
                    </td>
                    <td className="py-3.5 px-4 text-rose-700 font-medium">Reprinting ka poora kharcha</td>
                    <td className="py-3.5 px-4 text-stone-600">Limited edits</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold">Google Maps Navigation</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-bold bg-[#FAF4EB]">
                      Built-in 1-Click GPS Link
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">Nahi hota</td>
                    <td className="py-3.5 px-4 text-stone-600">Extra charge</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-semibold">Live RSVP Tracker</td>
                    <td className="py-3.5 px-4 text-emerald-800 font-bold bg-[#FAF4EB]">
                      Haan, Real-time counting
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">Nahi hota</td>
                    <td className="py-3.5 px-4 text-stone-600">Kewal premium packs me</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Optional Add-Ons */}
          <div className="bg-[#FFFDF9] rounded-3xl p-7 sm:p-10 border border-[#D6A64B]/30 shadow-xs">
            <div className="text-center space-y-2 mb-8">
              <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
                Optional Power-Ups
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#720E16]">
                Aapke Card Ko Aur Khaas Banane Ke Liye Add-Ons
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 max-w-md mx-auto">
                Inhe aap customize karte waqt apni marzi se add kar sakte hain (Koi compulsion nahi hai):
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addOns.map((addon, idx) => {
                const Icon = addon.icon;
                return (
                  <div
                    key={idx}
                    className="bg-[#FAF6EE] p-5 rounded-2xl border border-[#D6A64B]/25 flex items-start gap-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#720E16] text-[#EBB95E] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-stone-900">{addon.name}</h4>
                        <span className="text-xs font-bold text-[#720E16] bg-[#D6A64B]/20 border border-[#D6A64B]/40 px-2.5 py-0.5 rounded-md">
                          +{addon.price}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 leading-relaxed">{addon.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =================================================================== */}
        {/* 5. FAQ SECTION                                                      */}
        {/* =================================================================== */}
        <section className="max-w-4xl mx-auto px-4 sm:px-8 pb-14">
          <div className="text-center space-y-2 mb-8">
            <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
              Aapke Sawaal, Hamare Jawaab
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#720E16] flex items-center justify-center gap-2">
              <HelpCircle className="w-6 h-6 text-[#D6A64B]" />
              <span>Frequently Asked Questions</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-700">
              Pay-per-template model aur card validity se jude mukhya sawaal
            </p>
          </div>

          <div className="space-y-3.5">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#D6A64B]/30 shadow-2xs space-y-2"
              >
                <h4 className="text-sm sm:text-base font-bold text-stone-900 flex items-start gap-2">
                  <span className="text-[#720E16] font-bold">Q.</span>
                  <span>{faq.q}</span>
                </h4>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed pl-5">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* =================================================================== */}
        {/* 6. BOTTOM TATKAL BANNER                                             */}
        {/* =================================================================== */}
        <section className="max-w-5xl mx-auto px-4 sm:px-8 pb-16">
          <div className="bg-[#5A0A10] text-[#FFF8EA] rounded-3xl p-8 sm:p-10 shadow-xl border border-[#D6A64B]/40 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#EBB95E] font-bold">
                Indore Design Desk Support
              </span>
              <h3 className="text-2xl font-bold text-[#FFF8EA]">
                Shaadi Me Bas 2-3 Din Bache Hain?
              </h3>
              <p className="text-xs sm:text-sm text-[#FFF3DA]/85 max-w-lg">
                Hamari Tatkal Urgent Desk 2 ghante ke andar aapka digital card link bana kar active kar sakti hai.
              </p>
            </div>

            <a
              href="https://wa.me/919826012345?text=Namaste!%20Mujhe%20urgent%20wedding%20invitation%20setup%20chahiye"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md transition flex items-center gap-2 text-xs sm:text-sm shrink-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/whatsapp.png" alt="WhatsApp" className="w-5 h-5 object-contain" />
              <span>WhatsApp Tatkal Helpline</span>
            </a>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
