# VivahVaani — Customer Dashboard Improvement Plan

> **Status:** Planning Complete (Approval Pending)  
> **Brand Theme:** Background `#FDFBF7` / `#FAF6EE` | Primary Maroon `#720E16` | Dark Maroon `#50080E` | Antique Gold `#D6A64B` | Text `#2A1715`

---

## 1. Existing Project Mein Kya-Kya Already Implemented Hai?
- **Auth & Roles:** `Admin` (Client/Agency) aur `SuperAdmin` portals, JWT + HTTP-only cookies (`lib/auth.ts`, `lib/api-guard.ts`), aur `/dashboard/profile` + `PATCH /api/auth/me`.
- **Wedding & Functions:** `Wedding` aur `WeddingEvent` models + `/api/admin/weddings/[id]/events` CRUD (Haldi, Mehendi, Sangeet, Vivah, Reception, Google Maps URL, dress code).
- **Guest & RSVP Engine:** `Guest` model (`inviteCode`, `rsvpStatus`, `attendeeCount`, `attendingEvents`, `invitationSent`, `invitationSentAt`, `submittedAt`) + `/api/admin/weddings/[id]/guests` + public `/api/public/wedding/[slug]/rsvp`.
- **Live Invitation (`/w/[slug]`):** `?guest=<code>` parameter se personalized guest greeting (*"Honoured Guest: ..."*) + `/api/public/wedding/[slug]/render`.
- **Orders & Payments:** `Order` aur `Payment` models + Razorpay checkout (`/api/payment/create-order`, `/api/payment/verify`).

---

## 2. Final Sidebar & Pages Structure
1. **Overview** (`/dashboard`) — 8 Tracking Stats + Recent Activity + Pending Reminders
2. **Card Distribution (Guest List)** (`/dashboard/guests`) — Wedding Card Distribution Register
3. **Wedding & Functions** (`/dashboard/weddings` & `/dashboard/weddings/[id]`) — Bride/Groom, Venue, Google Maps, Ceremonies
4. **Wedding Gallery** (`/dashboard/gallery`) — Couple, Engagement, Pre-Wedding, Family, Moments photos
5. **Important Contacts** (`/dashboard/contacts`) — Caterer, Photographer, Decorator, DJ, Family Contacts
6. **Orders & Payments** (`/dashboard/orders`) — Purchased templates, Order ID, Amount, Status, Receipt
7. **Profile & Password** (`/dashboard/profile`) — Already Implemented ✅

*(Neeche: `Back to Home`, `Browse Templates`, `Sign Out`)*

---

## 3. Main Feature: Wedding Card Distribution Register (`/dashboard/guests`)
- **Guest Add / Import:**
  - Manual Add, Bulk Add, aur **Excel/CSV Import** + **Export to Excel/CSV**.
  - Fields: Name, Mobile (required), Email & Address (optional), **Category** (Rishtedaar, Family, Friends, Neighbours, Office, Business, Society), **Side** (`Bride Side` / `Groom Side`), **Family/Group Name**, **Expected Members**, **Notes**, **Invited Functions**.
- **6 Distribution Statuses:**
  1. `Not Sent` — Abhi card nahi bheja
  2. `Shared` — WhatsApp par share kiya (click hua, delivered confirm nahi)
  3. `SMS Sent` — SMS bheja
  4. `Delivered` — Provider ne delivery confirm ki
  5. `Viewed` — Guest ne `/w/[slug]?guest=<code>` open kiya
  6. `RSVP Received` — Guest ne response submit kiya
- **Table & Detail View:**
  - Filters: `Side`, `Category`, `Status`, Search.
  - Mobile par cards me convert hoga.
  - Har guest ka record: kab bheja, kis channel se, kab open hua, RSVP status, kitne members aayenge, kaunse functions attend karenge.

---

## 4. Bulk WhatsApp & Personalized Messages
- **Predefined Templates (`lib/messageTemplates.ts`):**
  - Wedding Invitation, Wedding Reminder, Wedding Tomorrow, Haldi Reminder, Sangeet Reminder, Reception Reminder, Thank You Message, Custom Message.
  - Auto-variables: `{guestName}`, `{coupleNames}`, `{weddingDate}`, `{functionName}`, `{venue}`, `{inviteLink}`.
  - Live preview & edit before sending.
- **Bulk Sending:**
  - Single guest, Selected guests, All guests, Only `Not Sent`, Only `Not Viewed` (reminder).
  - **Immediate (No API):** WhatsApp `wa.me` Send Queue modal (marks `Shared`).
  - **Automated API (Future/Optional):** WhatsApp Business API (Meta Cloud / Interakt / AiSensy) ya SMS (MSG91) — abhi project mein integrated nahi hai; `.env` keys + webhook (`/api/webhooks/whatsapp`) chahiye hoga `Delivered` status ke liye.

---

## 5. `Viewed` Tracking (`/w/[slug]?guest=<code>`)
- Existing `Guest.inviteCode` (8-char hex) ko reuse karenge.
- Jab guest `/w/[slug]?guest=<code>` open karega, backend `viewedAt` aur `viewCount` update karega aur status `Viewed` set karega (bina guest login ke).

---

## 6. Database Schema Updates Required
1. **`models/Guest.ts` (Extend):**
   - `side`: `"bride" | "groom"`
   - `category`: `"family" | "relative" | "friend" | "neighbour" | "office" | "business" | "society" | "other"`
   - `familyGroup`, `expectedMembers`, `address`, `notes`
   - `distributionStatus`: `"not_sent" | "shared" | "sms_sent" | "delivered" | "viewed" | "rsvp_received"`
   - `channel`: `"whatsapp" | "sms" | "link" | "manual"`
   - `viewedAt`, `viewCount`
2. **`models/Wedding.ts` (Extend):**
   - `gallery`: `[{ url, category, showOnInvite }]`
   - `vendorContacts`: `[{ name, phone, category, notes }]`

---

## 7. Implementation Roadmap (Phase-Wise)
- [ ] **Phase 1 (Core & Tracking):** `Guest` & `Wedding` schema update + `/w/[slug]?guest=<code>` `Viewed` tracking + Overview 8-stat cards & Recent Activity feed.
- [ ] **Phase 2 (Distribution Register):** `/dashboard/guests` (CRUD, Side & Category filters, CSV Import/Export, Personalized Message Preview & Bulk WhatsApp Queue).
- [ ] **Phase 3 (Content & Directory):** Wedding Gallery (`/dashboard/gallery`) + Important Contacts (`/dashboard/contacts`).
- [ ] **Phase 4 (Billing):** Orders & Payments history (`/dashboard/orders`) + Receipt view.

---

## 8. Bonus / Value-Add Features (Ye Bhi Add Kar Sakte Hain)
1. **Function-Wise Catering Headcount Summary:** Har function (Haldi, Sangeet, Vivah, Reception) ka alag confirmed guest/plate count — halwai/caterer ko exact number dene ke liye.
2. **9:16 WhatsApp Status / Save-the-Date Card Download:** Dashboard se hi WhatsApp Status size (9:16) ka "Save the Date" image/PDF download karne ka option.
3. **QR Code Generator (Physical Card / Gate Entry):** `/w/[slug]` ka ready-to-print QR Code download karne ka option.
4. **Guest Blessings & Wishes Wall:** RSVP ke saath aaye aashirwad/messages ko dashboard mein dekhna aur approve/hide karna.
5. **Quick "Live Preview" & Publish/Draft Toggle:** Dashboard ke andar se hi mobile preview dekhna aur card ko `Draft` se `Published` karna.
6. **Smart Reminder Suggestions:** Function se 1–2 din pehle dashboard khud bataye ki kitne guests ne card nahi dekha, aur 1-click reminder bhejne ka option de.

