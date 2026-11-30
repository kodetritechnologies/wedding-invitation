"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarHeart,
  Share2,
  MapPin,
  Check,
  Eye,
  Utensils,
  Smartphone,
  BellRing,
} from "lucide-react";
import { MdSavings } from "react-icons/md";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";

export default function FeaturesPage() {
  const [guestCount, setGuestCount] = useState(300);
  const [plateCost, setPlateCost] = useState(1200);

  // Typical unconfirmed no-show rate in Indian weddings without RSVP is ~22%
  const unconfirmedWastePlates = Math.round(guestCount * 0.22);
  const potentialSavings = unconfirmedWastePlates * plateCost;

  const comparisonRows = [
    {
      feature: "300 Parivaron Ka Total Kharcha",
      printed: "â‚¹35,000 â€“ â‚¹70,000 (Card + Box + Courier)",
      pdf: "â‚¹3,000 â€“ â‚¹8,000 (Graphic Designer)",
      shaadi: "â‚¹199 â€“ â‚¹599 (Poori Shaadi Ka Unlimited Access)",
      highlight: true,
    },
    {
      feature: "Catering Headcount Tracking",
      printed: "Koi tracking nahi (Andaze se)",
      pdf: "WhatsApp chat aur diary me confusion",
      shaadi: "Live real-time RSVP dashboard + plate count",
      highlight: true,
    },
    {
      feature: "Venue Directions (Google Maps)",
      printed: "Likha hua address, mehmaan bhatak jaate hain",
      pdf: "Static text, khud Maps me type karna padta hai",
      shaadi: "1-Click direct Google Maps GPS navigation",
      highlight: true,
    },
    {
      feature: "Multi-Day Timings & Dress Code",
      printed: "Alag-alag slips jo kho jaati hain",
      pdf: "Chhota text jise zoom karke padhna padta hai",
      shaadi: "Haldi, Sangeet & Vivah ke alag interactive cards",
      highlight: false,
    },
    {
      feature: "Last-Minute Muhurat/Venue Update",
      printed: "Print hone ke baad badal nahi sakte",
      pdf: "Purana PDF hi forward hota rehta hai",
      shaadi: "Dashboard se 1 minute me live update",
      highlight: false,
    },
    {
      feature: "Mehmaan Ka Aadar-Satkar",
      printed: "Pen se lifafe par naam likhna padta hai",
      pdf: "Sabko ek jaisa generic card bhejte hain",
      shaadi: "Screen par 'Honoured Guest: Sharma Ji & Parivar'",
      highlight: true,
    },
    {
      feature: "App Download / Login",
      printed: "Nahi",
      pdf: "Nahi",
      shaadi: "Zero App Download â€” Browser me 1 second me khulta hai",
      highlight: false,
    },
  ];

  const pillars = [
    {
      icon: Utensils,
      title: "Live Catering Headcount Tracker",
      desc: "Haldi me kitne log aayenge aur Reception me kitne? Mehmaan direct phone se Confirm ya Decline karte hain. Caterer ko exact plate count dijiye.",
      footer: "Plate wastage aur extra kharcha bachayein",
    },
    {
      icon: MapPin,
      title: "1-Click Direct Google Maps GPS",
      desc: "\"Bhaiya resort ka gate kahan hai?\" â€” Shaadi ke din 50 phone calls nahi aayenge. Card par tap karte hi seedha Google Maps navigation shuru ho jata hai.",
      footer: "Exact gate & parking location pin",
    },
    {
      icon: CalendarHeart,
      title: "Haldi Se Reception Ka Saaf Schedule",
      desc: "Har function ki alag date, shubh muhurat, dress code (jaise Haldi Peela, Sangeet Shimmer) aur venue ka alag card. Koi confusion nahi.",
      footer: "Phera timings & Baraat alerts",
    },
    {
      icon: Share2,
      title: "Personalized Mehmaan Aadar-Satkar",
      desc: "Sharma ji jab apna link kholenge to screen par likha aayega: 'Honoured Guest: Mr. Rajesh Sharma & Family'. Lifafe jaisa sammaan, bina pen uthaye.",
      footer: "VIP rishtedaaron ke liye unique links",
    },
    {
      icon: Smartphone,
      title: "Dada Ji & Nani Ji Ke Liye Super-Easy",
      desc: "Koi app install nahi karni, koi password ya OTP ka chakkar nahi. WhatsApp par aaye link par bas 1 tap karna hai aur patrika khul jaati hai.",
      footer: "Har Android aur iPhone par smooth chalta hai",
    },
    {
      icon: BellRing,
      title: "Instant Timing / Venue Updates",
      desc: "Mausam badla ya Baraat ka time aage hua? Dashboard me 1 minute me time update karein â€” link kholte hi sabhi mehmaano ko naya time dikhega.",
      footer: "Zero re-printing ya courier kharcha",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-stone-900 font-sans flex flex-col justify-between selection:bg-[#720E16]/15 selection:text-[#720E16]">
      <PublicHeader />

      <main className="flex-1">
        {/* 1. HERO SECTION (DARK ROYAL MAROON) */}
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
              <span>Khandani Shaan &bull; Modern Technology</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#FFF8EA] tracking-tight leading-[1.18]">
              Har Function Ka Pukhta Schedule,{" "}
              <span className="text-[#EBB95E] block mt-2">
                Zero Confusion Aur Zero Khana Barbaad
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#FFF3DA]/90 leading-relaxed max-w-2xl mx-auto">
              Mangal Patrika sirf ek digital card nahi hai â€” yeh aapke parivar ka personal wedding assistant hai jo shaadi ke din ke 50 phone calls bachata hai aur catering ka laakho rupaye ka nuksan rokta hai.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/w/aarav-diya"
                target="_blank"
                className="px-6 py-3.5 bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold rounded-xl shadow-md transition flex items-center gap-2 text-xs sm:text-sm"
              >
                <Eye className="w-4 h-4 text-[#42050D]" />
                <span>Live Sample Invitation Dekhein</span>
              </Link>
              <Link
                href="/templates"
                className="px-6 py-3.5 bg-[#42050A]/80 hover:bg-[#42050A] text-[#FFF8EA] font-bold rounded-xl border border-[#D6A64B]/40 transition text-xs sm:text-sm"
              >
                <span>Templates Gallery Dekhein</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. 6 CORE PILLARS (LIGHT CREAM) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-16 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
              Built For Real Indian Weddings
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#720E16]">
              6 Badi Pareshaniyan, Ek Smart Solution
            </h2>
            <p className="text-sm text-stone-700">
              Har feature Indian shaadiyon ki asli zaroorat ko dhyan me rakh kar banaya gaya hai.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pillars.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="bg-[#FFFDF9] rounded-3xl p-7 border border-[#D6A64B]/30 shadow-xs hover:border-[#D6A64B]/65 transition space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-[#720E16] text-[#EBB95E] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-[#720E16]">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-stone-700 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#D6A64B]/20 text-xs text-stone-800 font-semibold flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item.footer}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. INTERACTIVE CATERING SAVINGS CALCULATOR (DARK ROYAL MAROON) */}
        <section className="bg-[#5A0A10] text-[#FFF8EA] py-16 px-4 sm:px-8 border-y border-[#D6A64B]/25">
          <div className="max-w-5xl mx-auto">
            <div className="max-w-2xl space-y-2 mb-8">
              <span className="text-xs uppercase tracking-[0.22em] text-[#EBB95E] font-bold inline-flex items-center gap-1.5">
                <MdSavings className="w-4 h-4" />
                <span>Real Wedding Savings Calculator</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#FFF8EA]">
                Dekhiye Live RSVP Se Aapka Kitna Kharcha Bachega
              </h2>
              <p className="text-xs sm:text-sm text-[#FFF3DA]/85 leading-relaxed">
                Aamtaur par Indian weddings me bina RSVP ke 20% se 25% catering plates waste hoti hain kyunki exact headcount pata nahi hota.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-[#42050A]/90 p-6 sm:p-8 rounded-3xl border border-[#D6A64B]/35">
              {/* Sliders */}
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center text-xs sm:text-sm font-semibold mb-2">
                    <span className="text-[#FFF3DA]/90">Total Mehmaan (Guests):</span>
                    <span className="text-[#EBB95E] font-bold text-lg">{guestCount} Guests</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="1500"
                    step="50"
                    value={guestCount}
                    onChange={(e) => setGuestCount(Number(e.target.value))}
                    className="w-full accent-[#D6A64B] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#FFF3DA]/60 mt-1">
                    <span>100</span>
                    <span>500</span>
                    <span>1000</span>
                    <span>1500+</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center text-xs sm:text-sm font-semibold mb-2">
                    <span className="text-[#FFF3DA]/90">Per Plate Catering Cost:</span>
                    <span className="text-[#EBB95E] font-bold text-lg">â‚¹{plateCost} / plate</span>
                  </div>
                  <input
                    type="range"
                    min="600"
                    max="3500"
                    step="100"
                    value={plateCost}
                    onChange={(e) => setPlateCost(Number(e.target.value))}
                    className="w-full accent-[#D6A64B] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#FFF3DA]/60 mt-1">
                    <span>â‚¹600</span>
                    <span>â‚¹1500</span>
                    <span>â‚¹2500</span>
                    <span>â‚¹3500</span>
                  </div>
                </div>
              </div>

              {/* Result Box */}
              <div className="bg-[#2D0307] p-6 sm:p-7 rounded-2xl border border-[#D6A64B]/45 text-center space-y-3">
                <span className="text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-bold block">
                  Aapki Estimated Direct Saving
                </span>
                <div className="text-3xl sm:text-5xl font-bold text-[#FFF8EA] tracking-tight">
                  â‚¹{potentialSavings.toLocaleString("en-IN")}
                </div>
                <p className="text-xs sm:text-[13px] text-[#FFF3DA]/85 leading-snug">
                  Lagbhag <strong className="text-[#EBB95E]">{unconfirmedWastePlates} extra plates</strong> ka kharcha bachega! Mangal Patrika ka cost sirf â‚¹399â€“â‚¹599 hai.
                </p>
                <div className="pt-2">
                  <Link
                    href="/pricing"
                    className="inline-block px-5 py-2.5 bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold text-xs rounded-xl shadow-md transition"
                  >
                    Pricing &amp; Plans Dekhein
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. COMPARISON MATRIX (LIGHT CREAM) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-16">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-10">
            <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
              Honest Comparison
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#720E16]">
              Printed Card vs WhatsApp PDF vs Mangal Patrika
            </h2>
          </div>

          <div className="bg-[#FFFDF9] rounded-3xl border border-[#D6A64B]/30 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#5A0A10] text-[#FFF8EA] text-xs tracking-wider">
                    <th className="py-4 px-6 font-bold">Feature / Suvidha</th>
                    <th className="py-4 px-4 font-semibold text-[#FFF3DA]/80">Printed Physical Card</th>
                    <th className="py-4 px-4 font-semibold text-[#FFF3DA]/80">Generic WhatsApp PDF</th>
                    <th className="py-4 px-6 font-bold text-[#EBB95E] bg-[#42050A]">Mangal Patrika Royal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {comparisonRows.map((row, i) => (
                    <tr
                      key={i}
                      className={row.highlight ? "bg-[#FAF6EE]/70" : "bg-[#FFFDF9]"}
                    >
                      <td className="py-4 px-6 font-bold text-stone-900">{row.feature}</td>
                      <td className="py-4 px-4 text-stone-700">{row.printed}</td>
                      <td className="py-4 px-4 text-stone-700">{row.pdf}</td>
                      <td className="py-4 px-6 font-bold text-[#720E16] bg-[#FAF4EB] border-l border-[#D6A64B]/25">
                        <div className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{row.shaadi}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 5. BOTTOM CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-8 pb-16">
          <div className="bg-[#5A0A10] text-[#FFF8EA] rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl border border-[#D6A64B]/40">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#FFF8EA]">
              Apni Shaadi Ko Ek Royal Touch Dijiye
            </h2>
            <p className="text-xs sm:text-sm text-[#FFF3DA]/85 max-w-xl mx-auto leading-relaxed">
              Sirf 5 minute me aapka digital wedding card ready ho jayega. Live sample dekhiye ya direct template choose karke start karein.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/templates"
                className="px-6 py-3.5 bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold rounded-xl shadow-md transition text-xs sm:text-sm"
              >
                Create Wedding Patrika Now
              </Link>
              <Link
                href="/pricing"
                className="px-6 py-3.5 bg-[#42050A] hover:bg-[#330307] text-[#FFF8EA] font-bold rounded-xl border border-[#D6A64B]/40 transition text-xs sm:text-sm"
              >
                Check Affordable Pricing (â‚¹199+)
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
