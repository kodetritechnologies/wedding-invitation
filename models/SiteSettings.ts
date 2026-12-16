import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteSettings extends Document {
  siteName: string;
  siteTagline: string;
  logoUrl?: string;
  logoText?: string;
  faviconUrl?: string;
  address: {
    formattedAddress: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    workingHours: string;
  };
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    twitter?: string;
  };
  footer: {
    copyrightText: string;
    tagline: string;
  };
  announcementBar: {
    enabled: boolean;
    text: string;
  };
  popupBanner?: {
    enabled: boolean;
    imageUrl: string;
    linkUrl?: string;
  };
  defaultMusic?: {
    fileName?: string;
    fileUrl?: string;
  };
  defaultShagun?: {
    qrUrl?: string;
    upiId?: string;
    label?: string;
  };
  smtp?: {
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
    fromEmail?: string;
    fromName?: string;
  };
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    siteName: {
      type: String,
      default: "Mangal Patrika",
      trim: true,
    },
    siteTagline: {
      type: String,
      default: "Royal Digital Wedding Patrika & Multi-Client SaaS",
      trim: true,
    },
    logoUrl: {
      type: String,
      default: "",
      trim: true,
    },
    logoText: {
      type: String,
      default: "Mangal Patrika",
      trim: true,
    },
    faviconUrl: {
      type: String,
      default: "/favicon.ico",
      trim: true,
    },
    address: {
      formattedAddress: {
        type: String,
        default: "Vijay Nagar, Indore, Madhya Pradesh • 452010",
        trim: true,
      },
      city: {
        type: String,
        default: "Indore",
        trim: true,
      },
      state: {
        type: String,
        default: "Madhya Pradesh",
        trim: true,
      },
      pincode: {
        type: String,
        default: "452010",
        trim: true,
      },
      country: {
        type: String,
        default: "India",
        trim: true,
      },
    },
    contact: {
      email: {
        type: String,
        default: "namaste@Mangal Patrika.kodetri.com",
        trim: true,
      },
      phone: {
        type: String,
        default: "+91 98260 12345",
        trim: true,
      },
      whatsapp: {
        type: String,
        default: "919826012345",
        trim: true,
      },
      workingHours: {
        type: String,
        default: "Mon - Sun: 10:00 AM - 7:00 PM IST",
        trim: true,
      },
    },
    socialLinks: {
      instagram: { type: String, default: "", trim: true },
      facebook: { type: String, default: "", trim: true },
      youtube: { type: String, default: "", trim: true },
      twitter: { type: String, default: "", trim: true },
    },
    footer: {
      copyrightText: {
        type: String,
        default: "© 2026 Mangal Patrika. Partner by Kodetri Technologies.",
        trim: true,
      },
      tagline: {
        type: String,
        default: "“Kalyanam, Mangalyam, Shubham.” Reimagining Indian wedding invitations into timeless, interactive digital patrika experiences.",
        trim: true,
      },
    },
    announcementBar: {
      enabled: { type: Boolean, default: true },
      text: {
        type: String,
        default: "✦ शुभ विवाह • Royal Digital Wedding Patrika & Guest Management ✦",
        trim: true,
      },
    },
    popupBanner: {
      enabled: { type: Boolean, default: false },
      imageUrl: { type: String, default: "", trim: true },
      linkUrl: { type: String, default: "", trim: true },
    },
    defaultMusic: {
      fileName: { type: String, default: "", trim: true },
      fileUrl: { type: String, default: "", trim: true },
    },
    defaultShagun: {
      qrUrl: { type: String, default: "", trim: true },
      upiId: { type: String, default: "", trim: true },
      label: { type: String, default: "Shagun & Blessings", trim: true },
    },
    smtp: {
      host: { type: String, default: "", trim: true },
      port: { type: Number, default: 587 },
      secure: { type: Boolean, default: false },
      user: { type: String, default: "", trim: true },
      pass: { type: String, default: "" },
      fromEmail: { type: String, default: "", trim: true },
      fromName: { type: String, default: "", trim: true },
    },
  },
  {
    timestamps: true,
  }
);

if (
  mongoose.models.SiteSettings &&
  (!mongoose.models.SiteSettings.schema.path("smtp.pass") ||
    !mongoose.models.SiteSettings.schema.path("defaultShagun.upiId") ||
    !mongoose.models.SiteSettings.schema.path("popupBanner.imageUrl"))
) {
  delete mongoose.models.SiteSettings;
}

const SiteSettings: Model<ISiteSettings> =
  mongoose.models.SiteSettings || mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);

export default SiteSettings;
