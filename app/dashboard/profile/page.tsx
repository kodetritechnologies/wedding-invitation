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

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch("/api/auth/me");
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

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileMsg(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 256);
      setAvatar(dataUrl);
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, businessName, avatar }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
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
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#720E16]">
          Profile Settings
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Apna profile photo, naam, mobile number aur business details manage karein.
        </p>
      </div>

      <form
        onSubmit={handleProfileSave}
        className="bg-white rounded-2xl border border-[#D6A64B]/30 shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center gap-3 border-b border-stone-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-[#720E16]/10 text-[#720E16] flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#720E16]">Personal Information</h2>
            <p className="text-xs text-stone-500">Aapki account details aur profile photo</p>
          </div>
        </div>

        {/* Profile Photo Uploader */}
        <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-[#FDFBF7] border border-[#D6A64B]/25">
          <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#D6A64B] bg-[#720E16] text-[#FFF3DA] flex items-center justify-center shrink-0 shadow-sm">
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
            <div>
              <p className="text-sm font-bold text-stone-800">Profile Photo</p>
              <p className="text-xs text-stone-500">Ye photo header aur aapke account me dikhega.</p>
            </div>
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
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#720E16] hover:bg-[#5A0910] text-white text-xs font-semibold transition cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{avatar ? "Change Photo" : "Upload Photo"}</span>
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => setAvatar("")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-stone-600 text-xs font-semibold transition cursor-pointer"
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
            className={`p-3.5 rounded-xl text-sm flex items-center gap-2.5 ${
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#720E16]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">Email Address</label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-stone-500 text-sm cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">Mobile Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#720E16]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">Business / Studio Name (Optional)</label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Royal Events"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#720E16]"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{savingProfile ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
