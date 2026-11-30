"use client";

import Link from "next/link";
import {
  Palette,
  CalendarHeart,
  Share2,
  ArrowRight,
  Smartphone,
  Check,
  Heart,
  Eye,
} from "lucide-react";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";

export default function HowItWorksPage() {
  const steps = [
    {
      stepNum: "Step 01",
      number: "01",
      title: "Apni Pasand Ka Royal Template Chuniye",
      desc: "Templates gallery me jaakar apni shaadi ya function ke hisaab se Royal Rajwada, Floral, ya Vedic Gold design select karein aur live preview dekhein.",
      badge: "Instant Live Preview",
      icon: Palette,
      highlights: [
        "Mobile, Tablet & Desktop live preview",
        "Website, Video & PDF formats available",
        "Har template ka saaf one-time price",
      ],
    },
    {
      stepNum: "Step 02",
      number: "02",
      title: "5 Minute Me Shubh Details Bhariye",
      desc: "Dulha-Dulhan ke naam, parivar ka aashirvaad sandesh, shaadi ki tareekh aur background shehnai music aasani se enter karein.",
      badge: "Easy Guided Form",
      icon: Heart,
      highlights: [
        "Hinglish / English & Sanskrit shlokas",
        "Couple photos & family elders ke naam",
        "Kisi bhi waqt free live edit karein",
      ],
    },
    {
      stepNum: "Step 03",
      number: "03",
      title: "Haldi, Sangeet & Vivah Ke Functions Jodein",
      desc: "Har ceremony ka exact muhurat time, venue address, dress code aur direct Google Maps GPS link add karein taaki koi mehmaan bhatke nahi.",
      badge: "Multi-Day Itinerary",
      icon: CalendarHeart,
      highlights: [
        "1-Click Google Maps GPS pin",
        "Baraat, Phera & Reception timings",
        "Dress code suggestions per function",
      ],
    },
    {
      stepNum: "Step 04",
      number: "04",
      title: "WhatsApp Par Share Karein & Live RSVP Dekhein",
      desc: "Apna unique link (jaise /w/aarav-diya) sabhi groups aur rishtedaaron ko WhatsApp par bhejein aur dashboard me live plate headcount track karein.",
      badge: "1-Click WhatsApp Share",
      icon: Share2,
      highlights: [
        "VIP guest ke naam ke saath personal link",
        "Real-time RSVP & catering headcount",
        "Mehmaano ke liye zero app download",
      ],
    },
  ];

  const guestExperienceSteps = [
    {
      title: "1. WhatsApp Par Sundar Link Milti Hai",
      desc: "Mehmaan ko rich preview ke saath message milta hai: 'Pranaam! Aapko hamari shaadi me sadar aamantran hai.'",
    },
    {
      title: "2. 1-Tap Me Royal Patrika Khulti Hai",
      desc: "Bina kisi app ko install kiye ya login kiye, phone ke browser me royal digital card shandar animations aur music ke saath load hota hai.",
    },
    {
      title: "3. Direct Google Maps Navigation",
      desc: "Venue par tap karte hi phone me seedha Google Maps khul jata hai jo marriage garden ke gate tak ka rasta dikhata hai.",
    },
    {
      title: "4. 2-Second Me RSVP Headcount Submit",
      desc: "Mehmaan tap karte hain 'Attending - 3 Members' aur aapka catering dashboard real-time me update ho jata hai.",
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
              <span>4 Simple Steps &bull; 100% Frictionless</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#FFF8EA] tracking-tight leading-[1.18]">
              Kaise Kaam Karta Hai{" "}
              <span className="text-[#EBB95E] block mt-2">
                Mangal Patrika Digital Patrika?
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#FFF3DA]/90 leading-relaxed max-w-2xl mx-auto">
              Print aur courier ke jhanjhat ko alvida kahiye. Sirf 5 minute me aapka interactive wedding portal live ho jata hai â€” Google Maps, live RSVP aur WhatsApp sharing ke saath.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/templates"
                className="px-6 py-3.5 bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold rounded-xl shadow-md transition flex items-center gap-2 text-xs sm:text-sm"
              >
                <span>Templates Dekhein &amp; Shuru Karein</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/w/aarav-diya"
                target="_blank"
                className="px-6 py-3.5 bg-[#42050A]/80 hover:bg-[#42050A] text-[#FFF8EA] font-bold rounded-xl border border-[#D6A64B]/40 transition flex items-center gap-2 text-xs sm:text-sm"
              >
                <Eye className="w-4 h-4 text-[#EBB95E]" />
                <span>Live Sample Dekhein</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. 4 SIMPLE STEPS (LIGHT CREAM) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 py-16">
          <div className="text-center space-y-2.5 mb-12">
            <span className="text-xs uppercase tracking-[0.22em] text-[#720E16] font-bold">
              Step-By-Step Process
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#720E16]">
              Sirf 4 Aasaan Kadamo Me Taiyaar
            </h2>
            <p className="text-sm text-stone-700 max-w-xl mx-auto">
              Bina kisi technical knowledge ke, ghar baithe apni digital patrika banayein.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {steps.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.number}
                  className="bg-[#FFFDF9] rounded-3xl p-7 sm:p-8 border border-[#D6A64B]/30 shadow-xs hover:border-[#D6A64B]/60 transition flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-[#720E16] text-[#EBB95E] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#FAF4EB] text-[#720E16] border border-[#D6A64B]/35">
                          {st.badge}
                        </span>
                      </div>
                      <span className="text-3xl font-bold text-[#D6A64B]/45">
                        {st.number}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-[#720E16]">
                        {st.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone-700 mt-2 leading-relaxed">
                        {st.desc}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#D6A64B]/20 space-y-2">
                    {st.highlights.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs text-stone-700 font-medium">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. GUEST EXPERIENCE (DARK ROYAL MAROON) */}
        <section className="bg-[#5A0A10] text-[#FFF8EA] py-16 px-4 sm:px-8 border-y border-[#D6A64B]/25">
          <div className="max-w-6xl mx-auto">
            <div className="text-center space-y-2 mb-12">
              <span className="text-xs uppercase tracking-[0.22em] text-[#EBB95E] font-bold inline-flex items-center gap-1.5">
                <Smartphone className="w-4 h-4" />
                <span>Mehmaano Ka Anubhav</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#FFF8EA]">
                Aapke Mehmaano Ko Kaisa Dikhega?
              </h2>
              <p className="text-xs sm:text-sm text-[#FFF3DA]/85 max-w-lg mx-auto">
                Dada-Dadi se lekar doston tak, har kisi ke liye chalana behad aasaan.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {guestExperienceSteps.map((g, idx) => (
                <div
                  key={idx}
                  className="bg-[#42050A]/90 rounded-2xl p-6 border border-[#D6A64B]/30 space-y-2.5"
                >
                  <h3 className="text-sm sm:text-base font-bold text-[#EBB95E]">
                    {g.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#FFF3DA]/85 leading-relaxed">
                    {g.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. BOTTOM CTA (LIGHT CREAM) */}
        <section className="max-w-5xl mx-auto px-4 sm:px-8 py-16">
          <div className="bg-[#5A0A10] text-[#FFF8EA] rounded-3xl p-8 sm:p-12 text-center space-y-4 shadow-xl border border-[#D6A64B]/40">
            <h2 className="text-2xl sm:text-4xl font-bold text-[#FFF8EA]">
              Taiyaar Hain Apni Digital Patrika Banane Ke Liye?
            </h2>
            <p className="text-xs sm:text-sm text-[#FFF3DA]/85 max-w-xl mx-auto leading-relaxed">
              Sirf ek baar payment karein â€” koi subscription nahi. 5 minute me aapka invitation link ready ho jayega.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/templates"
                className="px-6 py-3.5 bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold rounded-xl shadow-md transition text-xs sm:text-sm"
              >
                Explore All Templates
              </Link>
              <Link
                href="/pricing"
                className="px-6 py-3.5 bg-[#42050A] hover:bg-[#330307] text-[#FFF8EA] font-bold rounded-xl border border-[#D6A64B]/40 transition text-xs sm:text-sm"
              >
                Check Transparent Pricing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
