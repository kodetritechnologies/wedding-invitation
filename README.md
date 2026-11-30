# Wedding Invitation Template ZIP Guide

Is guide me step-by-step bataya gaya hai ki Admin Panel ke Template Builder me upload karne ke liye **Template ZIP package** kaise banana hai.

---

## 1. Recommended Folder Structure

ZIP file ke andar sabhi `.html` files aur `manifest.json` **root** par hone chahiye, aur CSS, JS, images, fonts wagairah **`assets/`** folder ke andar:

```text
my-wedding-template.zip
├── manifest.json          (Required)
├── index.html             (Required - entry point)
├── engagement.html        (Optional extra pages)
├── haldi.html
├── venue.html
└── assets/
    ├── style/
    │   ├── common.css
    │   └── style.css
    ├── script/
    │   └── script.js
    └── images/
        ├── ganesh.png
        ├── hero-bg.png
        └── ...
```

> **Note:** Aap chahein to sabhi files ko directly ZIP ke root par rakh sakte hain (recommended), ya ek single top-level folder (e.g. `template/...`) ke andar. Upload ke time `TemplateManager` single root folder ko automatically flatten kar deta hai.

---

## 2. ZIP Validation Rules & Limits

Admin panel me upload karne par ZIP ko `ZipValidator` check karta hai:

- **Required files:** `manifest.json` aur `index.html` hona zaroori hai.
- **Max total uncompressed size:** `50 MB`
- **Max single file size:** `15 MB`
- **Max file count:** `200` files
- **Max directory depth:** `5` levels
- **Allowed file extensions:**
  - Code: `.html`, `.htm`, `.css`, `.js`, `.json`
  - Images: `.png`, `.jpg`, `.jpeg`, `.webp`, `.svg`, `.gif`, `.ico`
  - Fonts: `.woff`, `.woff2`, `.ttf`, `.otf`, `.eot`
  - Media: `.mp3`, `.wav`, `.ogg`, `.mp4`, `.webm`
- **Security:** Path traversal (`../` ya absolute paths) allowed nahi hai.

---

## 3. `manifest.json` Format

`manifest.json` template ki metadata, customer form fields, aur design settings define karta hai:

```json
{
  "name": "Royal Mahotsav – Vedic Card Slider",
  "description": "Luxury interactive Indian wedding invitation template.",
  "category": "wedding",
  "entry": "index.html",
  "version": "1.0.0",
  "customerFields": [
    {
      "key": "brideName",
      "label": "Bride Name",
      "type": "text",
      "required": true,
      "placeholder": "e.g. Ananya",
      "defaultValue": "Ananya"
    },
    {
      "key": "groomName",
      "label": "Groom Name",
      "type": "text",
      "required": true,
      "placeholder": "e.g. Rohan",
      "defaultValue": "Rohan"
    },
    {
      "key": "weddingDate",
      "label": "Wedding Date",
      "type": "date",
      "required": true,
      "defaultValue": "2026-12-15"
    },
    {
      "key": "googleMapsUrl",
      "label": "Google Maps Link",
      "type": "url",
      "defaultValue": "https://maps.google.com"
    }
  ],
  "designSettings": [
    {
      "key": "primaryColor",
      "label": "Primary Color",
      "type": "color",
      "default": "#b81414"
    },
    {
      "key": "goldColor",
      "label": "Gold Accent",
      "type": "color",
      "default": "#facc15"
    },
    {
      "key": "backgroundColor",
      "label": "Background Color",
      "type": "color",
      "default": "#0a0505"
    },
    {
      "key": "textColor",
      "label": "Text Color",
      "type": "color",
      "default": "#f1f5f9"
    }
  ]
}
```

### Supported `customerFields` types
`text`, `textarea`, `date`, `time`, `number`, `email`, `phone`, `url`, `image`, `gallery`, `audio`, `boolean`, `select`, `multi-select`, `repeater`

*(Har `key` me sirf letters, numbers, `-` aur `_` use karein: `/^[a-zA-Z0-9_-]+$/`.)*

### Supported `designSettings` types
`color`, `font`, `text`, `image`, `select`, `number`

---

## 4. HTML me Dynamic Placeholders & Theme Variables

### Customer Data Placeholders
HTML me `manifest.json` ke `customerFields` ki keys ko `{{key}}` format me likhein:

```html
<h1>{{brideName}} &amp; {{groomName}}</h1>
<p>Date: {{weddingDate}}</p>
<a href="{{googleMapsUrl}}" target="_blank" rel="noopener noreferrer">Get Directions</a>
```

- Nested keys ke liye dot notation use kar sakte hain: `{{contact.phone}}`
- Standard `{{key}}` automatically HTML-escape hota hai. Agar raw HTML chahiye ho to `{{{rawKey}}}` use karein (`<script>` tags strip ho jaate hain).

### Design Settings (CSS Variables)
`designSettings` ki camelCase keys automatically kebab-case CSS custom properties me convert hokar `:root` me inject hoti hain:
- `primaryColor` → `--primary-color`
- `goldColor` → `--gold-color`
- `backgroundColor` → `--background-color`
- `textColor` → `--text-color`

Apne CSS me fallback ke saath use karein:

```css
:root {
  --color-red: var(--primary-color, #b81414);
  --color-gold: var(--gold-color, #facc15);
  --color-bg-body: var(--background-color, #0a0505);
  --color-text-light: var(--text-color, #f1f5f9);
}
```

---

## 5. HTML me Asset & Page Linking Rules

Template render hote waqt `RenderingEngine` sabhi relative `href`, `src`, `poster`, aur inline `url(...)` paths ko automatically `/templates/<slug>/...` me rewrite karta hai.

1. **CSS / JS / Images ko `assets/` ke path se link karein:**
   ```html
   <link rel="stylesheet" href="assets/style/common.css">
   <img src="assets/images/ganesh.png" alt="Ganesh">
   <script src="assets/script/script.js"></script>
   ```
2. **Extra HTML pages ko root-relative link karein:**
   ```html
   <a href="index.html">Home</a>
   <a href="engagement.html">Engagement</a>
   <a href="venue.html">Venue</a>
   ```
3. **Empty links ke liye `href="#"` use karein** (`href="javascript:void(0)"` avoid karein, kyunki relative URL rewriter `javascript:` ko skip nahi karta).

---

## 6. ZIP Banane aur Upload Karne ke Steps

1. Ek folder me `manifest.json`, sabhi `.html` files, aur `assets/` folder rakhein.
2. Sabhi files aur `assets/` folder ko select karke **Compress to ZIP** karein (Windows par: select all → Right Click → **Compress to... → ZIP file**).
   - Dhyaan rahe ki ZIP ke andar `manifest.json` aur `index.html` root par (ya ek single outer folder ke andar) hon.
3. **Admin Panel → Templates** me jaakar naya template create karein (ya existing template kholein) aur ZIP upload karein.
4. Upload ke baad **Visual Editor** me folder tree aur live preview check karein.

---

## 7. Ready-to-Upload ZIPs Kahan Store Karein

Project root ko clean rakhne ke liye sabhi ready-to-upload template ZIPs aur unke thumbnails **`template-packages/<template-name>/`** folder me store kiye jaate hain (root folder me nahi):

```text
template-packages/
└── royal-mahotsav/
    ├── royal-card-slider-template.zip
    └── royal-mahotsav-thumbnail.jpg
```

Jab bhi naya template ZIP ya thumbnail banayein, use `template-packages/<template-name>/` ke andar save karein.
