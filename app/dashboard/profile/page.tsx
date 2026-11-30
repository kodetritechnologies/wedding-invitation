"use client";

import { useEffect, useRef, useState } from "react";
import { User, CheckCircle2, AlertCircle, Loader2, Save, Camera, Trash2 } from "lucide-react";

function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > height) {
          if (width > maxSize) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          }
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function DashboardProfilePage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [avatar, setAvatar] = useState("");

  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getAuthHeaders = (withJson = false): Record<string, string> => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
        : null;
    const headers: Record<string, string> = {};
    if (withJson) headers["Content-Type"] = "application/json";
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me", {
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            setName(data.user.name || "");
            setEmail(data.user.email || "");
            setPhone(data.user.phone || "");
            setBusinessName(data.user.businessName || "");
            setAvatar(data.user.avatar || "");
          }
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const saveAvatarOnly = async (nextAvatar: string) => {
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: getAuthHeaders(true),
        credentials: "include",
        body: JSON.stringify({ avatar: nextAvatar }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAvatar(data.user?.avatar || nextAvatar);
        setProfileMsg({
          type: "success",
          text: nextAvatar ? "Profile photo updated!" : "Profile photo removed!",
        });
        window.dispatchEvent(new Event("profile-updated"));
      } else {
        setProfileMsg({ type: "error", text: data.error || "Photo save karne me error aaya." });
      }
    } catch {
      setProfileMsg({ type: "error", text: "Network error. Dobara koshish karein." });
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 256);
      setAvatar(dataUrl);
      await saveAvatarOnly(dataUrl);
    } catch {
      setProfileMsg({ type: "error", text: "Image load karne me error aaya. Valid JPG/PNG file chunein." });
    }
    e.target.value = "";
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: getAuthHeaders(true),
        credentials: "include",
        body: JSON.stringify({ name, phone, businessName, avatar }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.user) {
          setAvatar(data.user.avatar || "");
        }
        setProfileMsg({ type: "success", text: "Profile details successfully update ho gayi hain!" });
        window.dispatchEvent(new Event("profile-updated"));
      } else {
        setProfileMsg({ type: "error", text: data.error || "Profile update karne me error aaya." });
      }
    } catch {
      setProfileMsg({ type: "error", text: "Network error. Dobara koshish karein." });
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#720E16]" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <form
        onSubmit={handleProfileSave}
        className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden"
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />

        <div className="px-6 py-4 bg-[#FAF4EB]/60 border-b border-[#EADBCE] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shadow-xs">
            <User className="w-4 h-4" />
          </div>
          <h2 className="text-base font-semibold text-[#6B0D14]">Personal Information</h2>
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          {/* Profile Photo Uploader */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-[#FAF4EB]/60 border border-[#EADBCE]">
            <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#D6A64B] bg-[#6B0D14] text-[#FFF3DA] flex items-center justify-center shrink-0 shadow-sm">
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt={name || "Profile"} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-bold uppercase">
                  {name ? name.trim().charAt(0) : <User className="w-8 h-8" />}
                </span>
              )}
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <p className="text-sm font-semibold text-stone-800">Profile Photo</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] border border-[#D6A64B]/50 text-xs font-semibold transition cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#EBB95E]" />
                  <span>{avatar ? "Change Photo" : "Upload Photo"}</span>
                </button>
                {avatar && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatar("");
                      saveAvatarOnly("");
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#EADBCE] bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-stone-600 text-xs font-semibold transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 ${
                profileMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
            >
              {profileMsg.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              )}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Aapka poora naam"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">Email Address</label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCE] bg-[#FAF4EB]/50 text-stone-500 text-sm cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">Business / Studio Name (Optional)</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Royal Events"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#EADBCE]/70">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm border-2 border-[#D6A64B]/60 shadow-md transition cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#EBB95E]" />}
              <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
