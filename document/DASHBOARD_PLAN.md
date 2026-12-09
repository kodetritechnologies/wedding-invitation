# Mangal Patrika — Customer Dashboard Improvement Plan

> **Status:** Core Dashboard Phases 1–4 Complete ✅ (Bonus Features & Paid Auto-Notification APIs Pending)  
> **Brand Theme:** Background `#FDFBF7` / `#FAF6EE` | Primary Maroon `#720E16` | Dark Maroon `#50080E` | Antique Gold `#D6A64B` | Text `#2A1715`

---

## 📋 Developer Handoff & Today's Changelog

### 🎯 Product Vision (Kya Banwana Hai)
User jab wedding card purchase karta hai, to usko ek complete **Customer Dashboard** milta hai jahan se wo:
1. Apne saare rishtedaaro/guests ka data store aur manage kar sake (Manual Add, Bulk Add, CSV Import/Export).
2. Sabko **Bulk WhatsApp** (`wa.me` free queue) ke through personalized wedding card link (`/w/[slug]?guest=<code>`) bhej sake.
3. **Live Tracking** dekh sake: kisne card dekha (`Viewed` + view count + timestamp), kisne nahi dekha, aur kisne RSVP submit kiya (`RSVP Received`).
4. Jin guests ne card nahi dekha, unhe **1-click Reminder** ya **Custom/Special Message** bhej sake.
5. Future me **Paid Add-on** ke roop me **Automatic Event-Wise Notifications** (Haldi, Mehendi, Sangeet, Vivah, Reception) WhatsApp Business API + Cron ke through enable kiye ja sakein.

### ✅ Aaj Kya-Kya Implement Ho Chuka Hai (Completed Work)
- **Overview Enhancements (`/dashboard`):** `GET /api/customer/overview` + `components/dashboard/OverviewTrackingSection.tsx` (8 Tracking Stat Cards, Recent Activity Feed, Pending Reminders with 1-click WhatsApp Remind).
- **Card Distribution Register (`/dashboard/guests`):** `app/dashboard/guests/page.tsx` + `lib/messageTemplates.ts` (Manual Add with Address/Notes, Bulk Add, CSV Import/Export, Side/Category/Status/Search filters, Bulk WhatsApp `wa.me` Send Queue, Custom Messages).
- **Live `Viewed` Tracking:** `POST /api/public/wedding/[slug]/view` + wired into `app/w/[slug]/page.tsx` (`?guest=<code>` automatically updates `viewCount`, `viewedAt`, and `distributionStatus: "viewed"`).
- **Wedding Gallery (`/dashboard/gallery`):** `models/Wedding.ts` (`gallery`) + `/api/customer/weddings/[id]/gallery` + `app/dashboard/gallery/page.tsx` (Categories, Upload/URL, `On Card`/`Hidden` toggle, Delete).
- **Important Contacts (`/dashboard/contacts`):** `models/Wedding.ts` (`vendorContacts`) + `/api/customer/weddings/[id]/contacts` + `app/dashboard/contacts/page.tsx` (Vendor/Family categories, Add/Delete, 1-click Call & WhatsApp).
- **Orders & Payments Receipt (`/dashboard/orders`):** Printable / Save PDF Payment Receipt modal added in `app/dashboard/orders/page.tsx`.
- **Shagun Register (`/dashboard/family-guests`):** Renamed in `app/dashboard/layout.tsx` sidebar to keep Shagun tracking separate from Card Distribution.
- **Performance & Template Card UI:** `next.config.ts` optimizations, dynamic imports (`jspdf`, `html-to-image`, `@monaco-editor/react`, `RazorpayCheckoutModal`), `TemplateCard.tsx` (`430px` desktop height), `PdfPreviewModal.tsx` (3-screen modal), and global contact/WhatsApp number updated to `6266021949`.

### ⏭️ Aage Kya Karna Hai (Next Steps for Developer)
1. **Bonus Features (Section G):** Function-Wise Catering Headcount, 9:16 WhatsApp Status Download, QR Code Generator, Guest Blessings Wall, Publish/Draft Toggle, Smart Reminder Suggestions.
2. **Automatic Background Notifications (Section 3):** WhatsApp Business API (Meta Cloud / Interakt / AiSensy) + Webhook (`/api/webhooks/whatsapp`) + Cron Scheduler (`CRON_SECRET`) for automated event-wise reminders.

---

## ✅ 1. Jo Ho Gaya Hai (Already Implemented)

### A. Auth, Profile & Orders
- **Auth & Roles:** `Admin` (Client/Agency) aur `SuperAdmin` portals, JWT + HTTP-only cookies (`lib/auth.ts`, `lib/api-guard.ts`).
- **Profile & Password (`/dashboard/profile`):** Implemented + `PATCH /api/auth/me`.
- **Orders & Payments (`/dashboard/orders`):** `Order` aur `Payment` models + Razorpay checkout (`/api/payment/create-order`, `/api/payment/verify`) + `/dashboard/orders` page.

### B. Dashboard Core Pages
- **Overview (`/dashboard`):** Dashboard overview page (`app/dashboard/page.tsx`) implemented.
- **Wedding & Functions (`/dashboard/weddings` & `/dashboard/weddings/[id]`):** `Wedding` aur `WeddingEvent` models + `/api/customer/weddings` & `/events` CRUD (Haldi, Mehendi, Sangeet, Vivah, Reception, Google Maps URL, dress code).
- **Family Guests (`/dashboard/family-guests`):** Guest/Client management + `/api/customer/clients` & `/api/customer/clients/import` APIs.
- **Guest & RSVP Engine:** `Guest` model (`inviteCode`, `rsvpStatus`, `attendeeCount`, `attendingEvents`, `invitationSent`, `invitationSentAt`, `submittedAt`) + `/api/customer/weddings/[id]/guests` + public `/api/public/wedding/[slug]/rsvp`.
- **Live Invitation (`/w/[slug]`):** `?guest=<code>` parameter se personalized guest greeting (*"Honoured Guest: ..."*) + `/api/public/wedding/[slug]/render`.

---

## ⏳ 2. Jo Baki Hai (Pending Implementation)

### 🔥 Priority #1: Core USP — Guest Data, Bulk Card Sending, Auto Event mil

### A. Pending Sidebar Pages & Enhancements
1. **Overview Enhancements (`/dashboard`) — ✅ Done:**
   - [x] **8 Tracking Stat Cards:** Total Guests, Cards Sent, Viewed, RSVP Confirmed, Total Expected Plates/Members, Pending Reminders, Active Functions, aur Total Orders.
   - [x] **Recent Activity Feed:** Latest guest views, new RSVPs, aur card shares ka live timeline.
   - [x] **Pending Reminders:** Unseen/unresponded guests ke liye 1-click WhatsApp reminder shortcut.
2. **Card Distribution (Guest List) (`/dashboard/guests`) — ✅ Done:**
   - [x] Dedicated Wedding Card Distribution Register (Guest CRUD, Address & Notes, CSV Import/Export, Bulk WhatsApp & Live `Viewed` Tracking).
3. **Wedding Gallery (`/dashboard/gallery`) — ✅ Done:**
   - [x] **Photo Categories:** Couple, Engagement, Pre-Wedding, Family, aur Moments.
   - [x] **Features:** Multiple photo upload, delete, caption/order set karna, aur `showOnInvite` toggle (taaki user decide kar sake kaunsi photos live `/w/[slug]` card par dikhengi).
   - [x] **Backend:** `Wedding.gallery` array + `/api/customer/weddings/[id]/gallery` CRUD.
4. **Important Contacts (`/dashboard/contacts`) — ✅ Done:**
   - [x] **Contact Categories:** Caterer / Halwai, Photographer, Decorator, DJ / Band, Pandit Ji, aur Key Family Contacts.
   - [x] **Features:** Add/Delete contact (Name, Phone, Category, Notes), 1-click Call (`tel:`) aur WhatsApp (`wa.me`) buttons, aur category filter.
   - [x] **Backend:** `Wedding.vendorContacts` array + `/api/customer/weddings/[id]/contacts` CRUD.
5. **Orders & Payments Receipt (`/dashboard/orders`) — ✅ Done:**
   - [x] Existing orders list mein **Printable / Downloadable Receipt** modal aur payment transaction details view add kiya. 

### B. Wedding Card Distribution Register (`/dashboard/guests`) — ✅ Done
- **Guest Add / Import:**
  - [x] Manual Add, Bulk Add, aur **Excel/CSV Import** + **Export to Excel/CSV**.
  - Fields: Name,Whatsapp Mobile number (required), Email & Address (optional), **Category** (Rishtedaar, Family, Friends, Neighbours, Office, Business, Society), **Side** (`Bride Side` / `Groom Side`), **Family/Group Name**, **Expected Members**, **Notes**, **Invited Functions**.
- [x] **6 Distribution Statuses:**
  1. `Not Sent` — Abhi card nahi bheja
  2. `Shared` — WhatsApp par share kiya (click hua, delivered confirm nahi)
  3. `SMS Sent` — SMS bheja
  4. `Delivered` — Provider ne delivery confirm ki
  5. `Viewed` — Guest ne `/w/[slug]?guest=<code>` open kiya
  6. `RSVP Received` — Guest ne response submit kiya
- [x] **Table & Detail View:**
  - Filters: `Side`, `Category`, `Status`, Search.
  - Mobile par cards me convert hoga.
  - Har guest ka record: kab bheja, kis channel se, kab open hua, RSVP status, kitne members aayenge, kaunse functions attend karenge.

### C. Bulk WhatsApp & Personalized Messages — ✅ Done
- [x] **Predefined Templates (`lib/messageTemplates.ts`):**
  - Wedding Invitation, Wedding Reminder, Wedding Tomorrow, Haldi Reminder, Sangeet Reminder, Reception Reminder, Thank You Message, Custom Message.
  - Auto-variables: `{guestName}`, `{coupleNames}`, `{weddingDate}`, `{functionName}`, `{venue}`, `{inviteLink}`.
  - Live preview & edit before sending.
- [x] **Bulk Sending:**
  - Single guest, Selected guests, All guests, Only `Not Sent`, Only `Not Viewed` (reminder).
  - **Immediate (No API):** WhatsApp `wa.me` Send Queue modal (marks `Shared`).
  - **Automated API (Future/Optional):** WhatsApp Business API (Meta Cloud / Interakt / AiSensy) ya SMS (MSG91) — `.env` keys + webhook (`/api/webhooks/whatsapp`) chahiye hoga `Delivered` status ke liye.

### D. `Viewed` Tracking (`/w/[slug]?guest=<code>`) — ✅ Done
- [x] Existing `Guest.inviteCode` (8-char hex) ko reuse kiya hai.
- [x] Jab guest `/w/[slug]?guest=<code>` open karega, backend `viewedAt` aur `viewCount` update karega aur status `Viewed` set karega (bina guest login ke).

### E. Database Schema Updates Required — ✅ Done
1. [x] **`models/Guest.ts` (Extended):**
   - `side`, `category`, `familyGroup`, `expectedMembers`, `address`, `notes`, `distributionStatus`, `channel`, `viewedAt`, `viewCount`
2. [x] **`models/Wedding.ts` (Extended):**
   - `gallery`: `[{ url, category, caption, showOnInvite }]`
   - `vendorContacts`: `[{ name, phone, category, notes }]`

### F. Implementation Roadmap (Remaining Phases) — ✅ Done
- [x] **Phase 1 (Core & Tracking):** `Guest` & `Wedding` schema update + `/w/[slug]?guest=<code>` `Viewed` tracking + Overview 8-stat cards & Recent Activity feed.
- [x] **Phase 2 (Distribution Register):** `/dashboard/guests` (CRUD, Side & Category filters, CSV Import/Export, Personalized Message Preview & Bulk WhatsApp Queue).
- [x] **Phase 3 (Content & Directory):** Wedding Gallery (`/dashboard/gallery`) + Important Contacts (`/dashboard/contacts`).
- [x] **Phase 4 (Billing Polish):** Orders & Payments receipt view enhancement.

### G. Bonus / Value-Add Features
1. **Function-Wise Catering Headcount Summary:** Har function (Haldi, Sangeet, Vivah, Reception) ka alag confirmed guest/plate count — halwai/caterer ko exact number dene ke liye.
2. **9:16 WhatsApp Status / Save-the-Date Card Download:** Dashboard se hi WhatsApp Status size (9:16) ka "Save the Date" image/PDF download karne ka option.
3. **QR Code Generator (Physical Card / Gate Entry):** `/w/[slug]` ka ready-to-print QR Code download karne ka option.
4. **Guest Blessings & Wishes Wall:** RSVP ke saath aaye aashirwad/messages ko dashboard mein dekhna aur approve/hide karna.
5. **Quick "Live Preview" & Publish/Draft Toggle:** Dashboard ke andar se hi mobile preview dekhna aur card ko `Draft` se `Published` karna.
6. **Smart Reminder Suggestions:** Function se 1–2 din pehle dashboard khud bataye ki kitne guests ne card nahi dekha, aur 1-click reminder bhejne ka option de.

---

## 🔌 3. External APIs Required (Bahar Se Lagne Wali APIs)

1. **WhatsApp Business API (Bulk & Automated Messages + Delivery/Read Status):**
   - **Providers:** Meta WhatsApp Cloud API (official), **Interakt**, **AiSensy**, ya **Wati**.
   - **Use:** Bulk wedding card sending, automatic event reminders, custom messages, aur webhook (`/api/webhooks/whatsapp`) ke through `Sent` / `Delivered` / `Read` status track karne ke liye.
   - **Env Keys:** `WHATSAPP_API_URL`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
2. **SMS Gateway API (Fallback / Non-WhatsApp Guests):**
   - **Providers:** **MSG91** (India DLT-compliant) ya **Twilio**.
   - **Use:** Jin guests ke paas WhatsApp nahi hai ya SMS reminder bhejna ho.
   - **Env Keys:** `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID`.
3. **Background Scheduler / Cron Service (Automatic Event Notifications):**
   - **Providers:** **Vercel Cron**, **Upstash QStash**, ya server-side `node-cron`.
   - **Use:** Har event (Haldi, Mehendi, Sangeet, Vivah, Reception) se pehle automatic notification jobs trigger karne ke liye.
   - **Env Keys:** `CRON_SECRET` (aur `QSTASH_TOKEN` agar Upstash use karein).
4. **Cloud Media Storage (Optional — Wedding Gallery & PDF/Status Cards):**
   - **Providers:** **Cloudinary** ya **AWS S3 / Cloudflare R2**.
   - **Use:** Wedding Gallery photos aur 9:16 WhatsApp Status images fast CDN ke saath serve karne ke liye.

