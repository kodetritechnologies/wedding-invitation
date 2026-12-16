"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  Mail,
  Phone,
  Save,
  Check,
  AlertCircle,
  Loader2,
  ExternalLink,
  Music,
  Upload,
  X,
  QrCode,
  Image as ImageIcon,
} from "lucide-react";
import { compressImageToDataUrl } from "@/lib/draftStorage";

interface SiteSettingsState {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  logoText: string;
  faviconUrl: string;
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
    instagram: string;
    facebook: string;
    youtube: string;
    twitter: string;
  };
  footer: {
    copyrightText: string;
    tagline: string;
  };
  announcementBar: {
    enabled: boolean;
    text: string;
  };
  popupBanner: {
    enabled: boolean;
    imageUrl: string;
    linkUrl: string;
  };
  defaultMusic: {
    fileName: string;
    fileUrl: string;
  };
  defaultShagun: {
    qrUrl: string;
    upiId: string;
    label: string;
  };
}

export default function WebsiteSettingsPage() {
  const [siteSettings, setSiteSettings] = useState<SiteSettingsState>({
    siteName: "Mangal Patrika",
    siteTagline: "Har Shaadi Ki Shuruaat, Ek Khoobsurat Nimantran",
    logoUrl: "/logo.webp",
    logoText: "Mangal Patrika",
    faviconUrl: "/favicon.ico",
    address: {
      formattedAddress: "Vijay Nagar, Indore, Madhya Pradesh • 452010",
      city: "Indore",
      state: "Madhya Pradesh",
      pincode: "452010",
      country: "India",
    },
    contact: {
      email: "namaste@Mangal Patrika.com",
      phone: "+91 62660 21949",
      whatsapp: "919826012345",
      workingHours: "10 AM - 7 PM IST",
    },
    socialLinks: {
      instagram: "",
      facebook: "",
      youtube: "",
      twitter: "",
    },
    footer: {
      copyrightText: "© 2026 Mangal Patrika. All rights reserved.",
      tagline: "हर शादी की शुरुआत, एक खूबसूरत निमंत्रण",
    },
    announcementBar: {
      enabled: true,
      text: "✦ विवाहवाणी • हर शादी की शुरुआत, एक खूबसूरत निमंत्रण ✦",
    },
    popupBanner: {
      enabled: false,
      imageUrl: "",
      linkUrl: "",
    },
    defaultMusic: {
      fileName: "",
      fileUrl: "",
    },
    defaultShagun: {
      qrUrl: "",
      upiId: "",
      label: "Shagun & Blessings",
    },
  });

  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);
  const [settingsError, setSettingsError] = useState("");

  useEffect(() => {
    async function fetchSettings() {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_super_admin_token")
            : null;

        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("/api/admin/settings", {
          headers,
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.settings) {
            setSiteSettings((prev) => ({
              ...prev,
              ...data.settings,
              address: {
                ...prev.address,
                ...(data.settings.address || {}),
              },
              contact: {
                ...prev.contact,
                ...(data.settings.contact || {}),
              },
              socialLinks: {
                ...prev.socialLinks,
                ...(data.settings.socialLinks || {}),
              },
              footer: {
                ...prev.footer,
                ...(data.settings.footer || {}),
              },
              announcementBar: {
                ...prev.announcementBar,
                ...(data.settings.announcementBar || {}),
              },
              popupBanner: {
                ...prev.popupBanner,
                ...(data.settings.popupBanner || {}),
              },
              defaultMusic: {
                ...prev.defaultMusic,
                ...(data.settings.defaultMusic || {}),
              },
              defaultShagun: {
                ...prev.defaultShagun,
                ...(data.settings.defaultShagun || {}),
              },
            }));
          }
        }
      } catch (err) {
        console.error("Failed to load settings", err);
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, []);

  const handleDefaultMusicUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingMusic(true);
    setSettingsError("");
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;
      const formData = new FormData();
      formData.append("file", file);

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/admin/upload-audio", {
        method: "POST",
        headers,
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to upload default music");
      }

      setSiteSettings((prev) => ({
        ...prev,
        defaultMusic: {
          fileName: data.fileName,
          fileUrl: data.fileUrl,
        },
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Audio upload failed";
      setSettingsError(msg);
    } finally {
      setUploadingMusic(false);
    }
  };

  const handleDefaultShagunQrUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 600, 0.85);
    if (dataUrl) {
      setSiteSettings((prev) => ({
        ...prev,
        defaultShagun: {
          ...prev.defaultShagun,
          qrUrl: dataUrl,
        },
      }));
    }
  };

  const handlePopupBannerUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 1400, 0.85);
    if (dataUrl) {
      setSiteSettings((prev) => ({
        ...prev,
        popupBanner: {
          ...prev.popupBanner,
          imageUrl: dataUrl,
        },
      }));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSuccess(false);
    setSettingsError("");

    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers,
        credentials: "include",
        body: JSON.stringify(siteSettings),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save website settings");
      }

      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setSettingsError(msg);
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white">Website Settings</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Configure website name, logo, address, contact numbers, and footer notes. Updates Header and Footer dynamically.
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition cursor-pointer w-fit"
        >
          <span>Open Website</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {settingsSuccess && (
        <div className="p-3 rounded-lg bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>Website settings saved successfully! Header and Footer updated.</span>
        </div>
      )}

      {settingsError && (
        <div className="p-3 rounded-lg bg-red-950 border border-red-800 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{settingsError}</span>
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* 1. Name & Logo */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
            Website Name &amp; Logo
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Website Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={siteSettings.siteName}
                onChange={(e) =>
                  setSiteSettings({ ...siteSettings, siteName: e.target.value })
                }
                placeholder="Mangal Patrika"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Tagline / Subtitle
              </label>
              <input
                type="text"
                value={siteSettings.siteTagline}
                onChange={(e) =>
                  setSiteSettings({ ...siteSettings, siteTagline: e.target.value })
                }
                placeholder="Har Shaadi Ki Shuruaat, Ek Khoobsurat Nimantran"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-medium text-zinc-300 mb-1">
                Logo Image URL
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={siteSettings.logoUrl}
                  onChange={(e) =>
                    setSiteSettings({ ...siteSettings, logoUrl: e.target.value })
                  }
                  placeholder="https://example.com/logo.png (Leave blank to use default text logo)"
                  className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500 "
                />
                {siteSettings.logoUrl && (
                  <div className="h-9 px-2 bg-zinc-950 border border-zinc-800 rounded-lg flex items-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={siteSettings.logoUrl}
                      alt="Logo"
                      className="h-6 w-auto object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Address */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
              Website Address (Dynamic in Footer &amp; Contact)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-medium text-zinc-300 mb-1">
                Full Formatted Address (Footer) <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={siteSettings.address.formattedAddress}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    address: { ...siteSettings.address, formattedAddress: e.target.value },
                  })
                }
                placeholder="Vijay Nagar, Indore, Madhya Pradesh • 452010"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">City</label>
              <input
                type="text"
                value={siteSettings.address.city}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    address: { ...siteSettings.address, city: e.target.value },
                  })
                }
                placeholder="Indore"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">State</label>
              <input
                type="text"
                value={siteSettings.address.state}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    address: { ...siteSettings.address, state: e.target.value },
                  })
                }
                placeholder="Madhya Pradesh"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">Pincode</label>
              <input
                type="text"
                value={siteSettings.address.pincode}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    address: { ...siteSettings.address, pincode: e.target.value },
                  })
                }
                placeholder="452010"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">Country</label>
              <input
                type="text"
                value={siteSettings.address.country}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    address: { ...siteSettings.address, country: e.target.value },
                  })
                }
                placeholder="India"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* 3. Contact & Helplines */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
              Contact &amp; Helplines
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Support Email <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={siteSettings.contact.email}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      contact: { ...siteSettings.contact, email: e.target.value },
                    })
                  }
                  placeholder="namaste@Mangal Patrika.kodetri.com"
                  className="w-full pl-8 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Helpline Phone <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  required
                  value={siteSettings.contact.phone}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      contact: { ...siteSettings.contact, phone: e.target.value },
                    })
                  }
                  placeholder="+91 98260 12345"
                  className="w-full pl-8 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                WhatsApp Number (digits only)
              </label>
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/whatsapp.webp"
                  alt="WhatsApp"
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 object-contain"
                />
                <input
                  type="text"
                  value={siteSettings.contact.whatsapp}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      contact: { ...siteSettings.contact, whatsapp: e.target.value },
                    })
                  }
                  placeholder="919826012345"
                  className="w-full pl-8 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500 "
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Working Hours
              </label>
              <input
                type="text"
                value={siteSettings.contact.workingHours}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    contact: { ...siteSettings.contact, workingHours: e.target.value },
                  })
                }
                placeholder="10 AM - 7 PM IST"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* 4. Top Banner & Footer text */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
            Announcement Banner &amp; Footer Text
          </h3>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-medium text-zinc-300">
                  Top Auspicious Strip Text
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-zinc-400">
                  <input
                    type="checkbox"
                    checked={siteSettings.announcementBar.enabled}
                    onChange={(e) =>
                      setSiteSettings({
                        ...siteSettings,
                        announcementBar: {
                          ...siteSettings.announcementBar,
                          enabled: e.target.checked,
                        },
                      })
                    }
                    className="rounded bg-zinc-950 border-zinc-700 text-amber-500"
                  />
                  <span>Enabled</span>
                </label>
              </div>
              <input
                type="text"
                value={siteSettings.announcementBar.text}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    announcementBar: {
                      ...siteSettings.announcementBar,
                      text: e.target.value,
                    },
                  })
                }
                placeholder="✦ शुभ विवाह • Royal Digital Wedding Patrika & Guest Management ✦"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Footer Motto / Shloka
              </label>
              <input
                type="text"
                value={siteSettings.footer.tagline}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    footer: { ...siteSettings.footer, tagline: e.target.value },
                  })
                }
                placeholder="“Kalyanam, Mangalyam, Shubham.” Reimagining Indian wedding invitations..."
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Footer Copyright Text
              </label>
              <input
                type="text"
                value={siteSettings.footer.copyrightText}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    footer: { ...siteSettings.footer, copyrightText: e.target.value },
                  })
                }
                placeholder="© 2026 Mangal Patrika. All rights reserved."
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* 6. Default Background Music (All Themes) */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-amber-500" />
                <span>Default Background Music (All Themes)</span>
              </h3>
              <p className="text-[11px] text-zinc-500 mt-1">
                Plays by default on all template previews &amp; invitations unless a customer uploads custom music or selects &ldquo;No Music&rdquo;.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium cursor-pointer transition border border-zinc-700 shrink-0">
                {uploadingMusic ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                ) : (
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{uploadingMusic ? "Uploading..." : "Upload Audio File"}</span>
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg"
                  className="hidden"
                  disabled={uploadingMusic}
                  onChange={(e) => {
                    handleDefaultMusicUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              <input
                type="text"
                value={siteSettings.defaultMusic.fileUrl}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    defaultMusic: {
                      fileName: siteSettings.defaultMusic.fileName || "Default Music",
                      fileUrl: e.target.value,
                    },
                  })
                }
                placeholder="Or paste audio URL (e.g. /uploads/music/shehnai.mp3 or https://...)"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            {siteSettings.defaultMusic.fileUrl && (
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-amber-300 truncate">
                    {siteSettings.defaultMusic.fileName || siteSettings.defaultMusic.fileUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteSettings({
                        ...siteSettings,
                        defaultMusic: { fileName: "", fileUrl: "" },
                      })
                    }
                    className="text-zinc-400 hover:text-red-400 flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                <audio
                  controls
                  src={siteSettings.defaultMusic.fileUrl}
                  className="w-full h-9"
                />
              </div>
            )}
          </div>
        </div>

        {/* Default Shagun QR & UPI Card */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-3">
            <QrCode className="w-4 h-4 text-amber-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Default Shagun QR &amp; UPI</h2>
              <p className="text-[11px] text-zinc-400">
                Used automatically on invitations when Shagun is enabled and no wedding or customer-level QR/UPI is set.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                  Default Section Heading
                </label>
                <input
                  type="text"
                  value={siteSettings.defaultShagun.label}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      defaultShagun: {
                        ...siteSettings.defaultShagun,
                        label: e.target.value,
                      },
                    })
                  }
                  placeholder="Shagun & Blessings"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                  Default UPI ID <span className="text-zinc-500">(auto-QR if no image)</span>
                </label>
                <input
                  type="text"
                  value={siteSettings.defaultShagun.upiId}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      defaultShagun: {
                        ...siteSettings.defaultShagun,
                        upiId: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. mangalpatrika@okaxis"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                Default QR Code Image
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium cursor-pointer transition border border-zinc-700 shrink-0">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Upload QR Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleDefaultShagunQrUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>

                <input
                  type="text"
                  value={siteSettings.defaultShagun.qrUrl}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      defaultShagun: {
                        ...siteSettings.defaultShagun,
                        qrUrl: e.target.value,
                      },
                    })
                  }
                  placeholder="Or paste QR image URL (https://...)"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {siteSettings.defaultShagun.qrUrl && (
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={siteSettings.defaultShagun.qrUrl}
                    alt="Default Shagun QR Preview"
                    className="w-14 h-14 object-contain rounded bg-white p-1"
                  />
                  <span className="text-[11px] text-zinc-400">Default QR active</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSiteSettings({
                      ...siteSettings,
                      defaultShagun: {
                        ...siteSettings.defaultShagun,
                        qrUrl: "",
                      },
                    })
                  }
                  className="text-zinc-400 hover:text-red-400 flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Website Popup Banner */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                  Website Popup Banner
                </h3>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Shows as a popup when a visitor opens the website. Closing it hides it for the current browser session.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={siteSettings.popupBanner.enabled}
              onClick={() =>
                setSiteSettings({
                  ...siteSettings,
                  popupBanner: {
                    ...siteSettings.popupBanner,
                    enabled: !siteSettings.popupBanner.enabled,
                  },
                })
              }
              className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 self-start sm:self-center"
            >
              <span
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  siteSettings.popupBanner.enabled ? "bg-amber-500" : "bg-zinc-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    siteSettings.popupBanner.enabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </span>
              <span
                className={`text-xs font-semibold ${
                  siteSettings.popupBanner.enabled ? "text-amber-400" : "text-zinc-400"
                }`}
              >
                {siteSettings.popupBanner.enabled ? "ON" : "OFF"}
              </span>
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-zinc-300 mb-1.5">
                Banner Image
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium cursor-pointer transition border border-zinc-700 shrink-0">
                  <Upload className="w-3.5 h-3.5 text-amber-400" />
                  <span>Upload Banner</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handlePopupBannerUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>

                <input
                  type="text"
                  value={siteSettings.popupBanner.imageUrl}
                  onChange={(e) =>
                    setSiteSettings({
                      ...siteSettings,
                      popupBanner: {
                        ...siteSettings.popupBanner,
                        imageUrl: e.target.value,
                      },
                    })
                  }
                  placeholder="Or paste banner image URL (https://...)"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-zinc-300 mb-1">
                Optional Click Link URL
              </label>
              <input
                type="text"
                value={siteSettings.popupBanner.linkUrl}
                onChange={(e) =>
                  setSiteSettings({
                    ...siteSettings,
                    popupBanner: {
                      ...siteSettings.popupBanner,
                      linkUrl: e.target.value,
                    },
                  })
                }
                placeholder="Optional: /templates or https://..."
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-white text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            {siteSettings.popupBanner.imageUrl && (
              <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-400">
                    Banner Preview ({siteSettings.popupBanner.enabled ? "Enabled" : "Disabled"})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSiteSettings({
                        ...siteSettings,
                        popupBanner: {
                          ...siteSettings.popupBanner,
                          imageUrl: "",
                        },
                      })
                    }
                    className="text-zinc-400 hover:text-red-400 flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={siteSettings.popupBanner.imageUrl}
                  alt="Website Popup Banner Preview"
                  className="max-h-52 w-auto rounded-lg border border-zinc-800 object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 rounded-lg font-bold text-xs text-zinc-950 uppercase tracking-wider bg-amber-500 hover:bg-amber-400 transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {savingSettings ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : settingsSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Website Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
