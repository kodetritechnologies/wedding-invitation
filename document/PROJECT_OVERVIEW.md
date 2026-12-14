# VivahVaani (Mangal Patrika) — Project Overview & Product Discovery

> **Document Type:** Product Discovery, Functional Architecture & Executive Overview  
> **Brand Identity:** **Mangal Patrika / VivahVaani** — *Powered by Kodetri Technologies*  
> **Tech Stack:** Next.js 16.4.6 (App Router + Turbopack), React 19, TypeScript 5, Tailwind CSS v4, MongoDB, Mongoose 9, JWT & Razorpay  

---

## 1. Executive Summary (Project Kya Hai?)

**Mangal Patrika (VivahVaani)** ek full-stack Multi-Tenant SaaS platform hai jo Indian weddings ke liye banaya gaya hai. Ye traditional paper *Lagan Patrika* aur static PDF cards ko modern, interactive, mobile-first **Digital Wedding Patrika** me badalta hai.

Platform par 3 main hisse hain:
```text
       ┌─────────────────────────────────────────────────────────────┐
       │                 Mangal Patrika (VivahVaani)                 │
       │      "Har Shaadi Ki Shuruaat, Ek Khoobsurat Nimantran"      │
       └──────────────────────────────┬──────────────────────────────┘
                                      │
            ┌─────────────────────────┼─────────────────────────┐
            ▼                         ▼                         ▼
   ┌──────────────────┐      ┌──────────────────┐      ┌──────────────────┐
   │  Public Portal   │      │Customer Dashboard│      │   Super Admin    │
   │  & Guest Patrika │      │  (Couple/Family) │      │ Platform Console │
   │   (/, /w/[slug]) │      │   (/dashboard)   │      │     (/admin)     │
   └──────────────────┘      └──────────────────┘      └──────────────────┘
```

---

## 2. Real-World Problems Jo Ye Solve Karta Hai

1. **Printing Cost & Paper Waste:** 300–800 physical cards print karwane me ₹35,000 se ₹1,50,000 tak kharch hota hai. Digital Patrika ek baar kharid kar hazaaro rishtedaaro ko bheja ja sakta hai.
2. **Venue Dhundhne Ki Dikkat:** Card me 1-click **Google Maps** navigation hota hai taaki guests bina bhatke seedhe venue par pahunch sakein.
3. **Catering & RSVP Headcount:** Guest kitne members ke saath aur kis function (Haldi, Sangeet, Vivah, Reception) me aayenge, iska live count milta hai.
4. **Card Distribution Tracking:** Kisne card dekha (`Viewed`), kisne nahi dekha, aur kisko reminder bhejna hai — sab dashboard me live dikhta hai.

---

## 3. Core Modules & Features

### A. Public Website (`/`, `/templates`, `/w/[slug]`)
- **Template Gallery (`/templates`):** Website, PDF, aur Video templates category-wise filter karne ke liye.
- **PDF Live Preview Modal (`PdfPreviewModal.tsx`):** PDF templates par click karne par 3-screen showcase modal khulta hai (mobile par horizontal scroll + dots).
- **Customize & Checkout (`/customize/[slug]`):** Bride/Groom details, functions, venue, aur Razorpay payment.
- **Live Wedding Card (`/w/[slug]?guest=<code>`):** Personalized guest greeting, functions timeline, Google Maps, aur RSVP form.

### B. Customer Dashboard (`/dashboard`)
- **Overview (`/dashboard`):** 8 Live Tracking Stat Cards, Recent Activity Feed, aur Pending Reminders (1-click WhatsApp Remind).
- **Card Distribution (`/dashboard/guests`):** Manual Add, Bulk Add, CSV Import/Export, Side/Category/Status/Search filters, aur Bulk WhatsApp (`wa.me`) Send Queue + Live `Viewed` tracking.
- **My Wedding Cards (`/dashboard/weddings`):** Wedding details, functions, aur venue edit karna.
- **Wedding Gallery (`/dashboard/gallery`):** Couple, Engagement, Pre-Wedding, Family, Moments photos + `On Card` / `Hidden` toggle.
- **Important Contacts (`/dashboard/contacts`):** Caterer, Photographer, Decorator, DJ, Pandit Ji, aur Family contacts + 1-click Call & WhatsApp.
- **Shagun Register (`/dashboard/family-guests`):** Kis family se kitna Shagun (Cash, UPI, Gift) mila uska record.
- **Orders & Receipts (`/dashboard/orders`):** Purchased templates history + Printable / Save PDF Payment Receipt.

### C. Admin Panel (`/admin`)
- Templates upload/manage karna, Monaco Code Editor, Theme Converter, Categories, Orders, Payments, FAQs, Testimonials, aur Website Settings.

---

## 4. Performance & Technical Highlights
- `next.config.ts` me gzip compression (`compress: true`), `AVIF`/`WebP` image formats, `optimizePackageImports`, aur static asset `Cache-Control` headers enabled hain.
- Heavy libraries (`jspdf`, `html-to-image`, `@monaco-editor/react`, `RazorpayCheckoutModal`, `PdfPreviewModal`) dynamic imports se lazy-load hoti hain.
