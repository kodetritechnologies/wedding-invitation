# VivahVaani vs. MyInvitations.io — Poori Comparison, Project Flow & Kya Baaki Hai (Hinglish)

> **Reference Website:** `https://myinvitations.io/`  
> **Hamara Project:** **VivahVaani** (`e:\Amantran\wedding-invitation`)  
> **Is File Ka Purpose:** Dono websites ka seedha comparison, kya unke paas hai jo hamare paas nahi hai, kya hamare paas unse better hai, hume kya improve karna chahiye (aur kya copy nahi karna chahiye), aur hamare project ka poora flow.

---

## 1. Seedha Comparison (MyInvitations.io vs. VivahVaani)

| Feature / Cheez | MyInvitations.io (Reference) | VivahVaani (Hamara Project) | Kaun Aage Hai? |
| :--- | :--- | :--- | :--- |
| **Main Product** | Video Invitations + PDF E-Cards | Interactive Website Invites + PDF/Video catalog | **Alag Focus** (Hamara Web Invite zyada smart hai) |
| **Interactive Web Invite (`/w/[slug]`)** | ❌ Zyadatar static PDF ya Video | ✅ Poora interactive mobile-first web patrika | **VivahVaani** |
| **Live RSVP & Khane Ka Headcount** | ❌ Basic / manual | ✅ Live RSVP tracker + plate count + guest blessings | **VivahVaani** |
| **VIP Personalized Guest Link** | ❌ Sabko ek jaisa card jata hai | ✅ Har mehmaan ka alag link (`?guest=<code>`) — naam ke saath | **VivahVaani** |
| **1-Click Google Maps GPS** | ❌ Sirf likha hua address | ✅ Har function ke saath 1-click Google Maps link | **VivahVaani** |
| **Multi-Day Functions (Haldi/Sangeet)** | ⚠️ PDF/Video ke pages | ✅ Har function ka alag interactive card + dress code | **VivahVaani** |
| **Kharidne Ke Baad Live Edit** | ❌ Dobara render/download karna padta hai | ✅ Dashboard se jitni baar chahein FREE live edit | **VivahVaani** |
| **HD Video Invitation Maker** | ✅ Photo + music daal kar HD MP4 video banta hai | ⚠️ Catalog me format hai, par automatic video generator nahi | **MyInvitations.io** |
| **Regional Languages** | ✅ Hindi, Tamil, Telugu, Punjabi, English, etc. | ⚠️ Abhi Hinglish/English + Sanskrit shlokas | **MyInvitations.io** |
| **Payment Se Pehle Preview** | ✅ Watermark ke saath preview | ✅ Live interactive preview (`/api/public/templates/[slug]/preview`) | **Barabar** |
| **Pricing Model** | One-time pay per template (₹399–₹500+) | One-time Pay-Per-Template (₹199 PDF, ₹399–₹599 Web, ₹999 VIP) | **VivahVaani** (Zyada saaf) |
| **Admin & Agency Dashboard** | Sirf unka internal system | ✅ Poora Super Admin + Client/Agency Dashboard | **VivahVaani** |

---

## 2. Unke Paas Kya Hai Jo Hamare Paas Nahi Hai?

1. **Automatic Video Invitation Maker (MP4 Download):**  
   - *Wo kya karte hain:* User apni photos aur gaana upload karta hai, naam-date dalta hai, aur WhatsApp Status / Reels ke liye HD MP4 video download kar leta hai.
   - *Hamara status:* Hamare paas `video` format catalog me hai, par automatic server-side video banane wala system abhi nahi hai.
2. **Alag-Alag Regional Languages:**  
   - *Wo kya karte hain:* Tamil, Telugu, Marathi, Gujarati, Punjabi, Bengali aur pure Hindi ke alag-alag templates dete hain.
   - *Hamara status:* Abhi hamara focus Hinglish/English aur Sanskrit shlokas par hai.
3. **WhatsApp Status (9:16 Vertical) Export:**  
   - *Wo kya karte hain:* Seedha phone status ke size ka video/card export dete hain.

---

## 3. Hamare Paas Kya Hai Jo Unke Paas Nahi Hai? (Hamari Asli Taaqat)

1. **Live Interactive Website Patrika (`/w/[slug]`):** Mehmaan sirf video nahi dekhte — wo Google Maps khol sakte hain, Shehnai sun sakte hain, aur RSVP confirm kar sakte hain.
2. **Live RSVP & Catering Bachat:** Kitne log aa rahe hain aur kitni plates banani hain, iska real-time hisaab milta hai (khana barbaad nahi hota).
3. **VIP Guest Samman (`?guest=<code>`):** Jab Sharma ji link kholte hain to screen par likha aata hai *"Honoured Guest: Sharma Ji & Parivar"*.
4. **Kharidne Ke Baad Bhi Unlimited Free Edits:** Agar muhurat ya venue badal jaye, toh dashboard me 1 minute me update kar do — sabhi mehmaano ko turant naya time dikhega.
5. **Agency / Multi-Tenant Dashboard:** Koi wedding planner ya studio bhi apne saare clients ki weddings ek jagah manage kar sakta hai.

---

## 4. Hume Kya Improve Karna Chahiye aur Kya Copy NAHI Karna Chahiye?

### ✅ Kya Zaroor Karna Chahiye (High-Value)
1. **Saare Pages Ka Royal Design Complete Karna:** Baaki bache public/account pages (`features`, `templates`, `customize`, `my-account`, `register`, etc.) ko homepage jaise Royal Maroon + Gold + Cream theme me lana (list `DESIGN_TRACKER.md` me hai).
2. **9:16 WhatsApp Status Share Card:** Bina heavy video server lagaye, user ko ek sundar 9:16 "Save the Date" image/PDF download karne ka option dena — taaki wo WhatsApp Status par laga sake.
3. **Language Presets:** Customize karte waqt Hindi, English, Gujarati, Marathi, Punjabi jaise shloka/label presets choose karne ka option dena.
4. **Chhote Technical Fixes:** Contact form ka data database me save hona aur mobile view har page par 100% smooth rehna.

### ❌ Kya Copy NAHI Karna Chahiye
1. **Interactive Web Invite Ko Mat Chhodna:** Hamari sabse badi USP interactive website + RSVP + Google Maps hai. Sirf static PDF/video par shift nahi hona hai.
2. **Abhi Heavy Video Rendering Server Mat Banana:** Server par automatic video render karna (FFmpeg/Remotion) bahut mehenga aur slow hota hai. Pehle 9:16 status card aur curated video templates better hain.
3. **Confusing Subscription Packages Mat Lana:** Hamara **One-Time Pay-Per-Template** model Indian families ke liye sabse simple aur best hai.

---

## 5. Hamare Project Ka Poora Flow (Shuru Se Aakhir Tak)

```
1. DISCOVERY (Public Pages)
   Home (/) → Categories / Trending Dekho → Templates (/templates)
   → Template Detail (/templates/[slug]) [Mobile/Tablet/Full Live Preview]

2. CUSTOMIZE & PAYMENT
   Customize (/customize/[slug]) → Dulha-Dulhan ka naam, date, venue, music dalo
   → Buy Now (Razorpay Checkout) → Order & Payment save hota hai

3. DASHBOARD MANAGEMENT (User / Agency)
   Login / Register (/register, /my-account) → Dashboard (/dashboard)
   → Wedding Manage (/dashboard/weddings/[id])
   → Functions add karo (Haldi, Sangeet, Vivah) + Google Maps link dalo
   → VIP Guests add karo → ?guest=<code> link banao → 1-Click WhatsApp Share
   → Live RSVP & Plate Count dekho

4. MEHMAAN KA EXPERIENCE (Live Invite)
   Mehmaan /w/[slug]?guest=<code> kholta hai
   → Apna naam + Shloka + Countdown + Shehnai Music dekhta hai
   → Functions ka time & Google Maps GPS dekhta hai
   → RSVP submit karta hai (Aa rahe hain / Kitne log / Blessings)

5. SUPER ADMIN PANEL
   Admin Login (/admin) → /admin/dashboard
   → Templates, Categories, FAQs, Testimonials, Orders, Payments, Website Settings manage karta hai
```

---

## 6. Abhi Kya-Kya Baaki Hai?

### A. Design / UI Ka Kaam (`DESIGN_TRACKER.md` ke hisaab se)
- **Complete Ho Chuke (`[x]`):** `app/page.tsx`, `app/templates/[slug]/page.tsx`, `app/pricing/page.tsx`
- **Agla Priority (Public & Account Pages):**
  - `app/features/page.tsx`
  - `app/templates/page.tsx`
  - `app/customize/[slug]/page.tsx`
  - `app/my-account/page.tsx` aur `app/register/page.tsx`
  - `app/about/page.tsx`, `app/contact/page.tsx`, `app/how-it-works/page.tsx`
  - Legal pages (`privacy`, `terms`, `refund-policy`)
- **Baad Me:** User Dashboard (`app/dashboard/*`) aur Admin Panel (`app/admin/*`).

### B. Functional Kaam
1. **9:16 WhatsApp Status Card Export** (MyInvitations.io jaisi shareability ke liye).
2. **Regional Language Presets** (`/customize/[slug]` aur `/w/[slug]` par).
3. **End-to-End Testing** (Razorpay payment → Wedding create → Guest RSVP poora flow test karna).
