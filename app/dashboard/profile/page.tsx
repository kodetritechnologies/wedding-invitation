"use client";

import { useEffect, useState } from "react";
import { User, Lock, CheckCircle2, AlertCircle, Loader2, Save, KeyRound } from "lucide-react";

export default function DashboardProfilePage() {
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [passwordMsg, setPasswordMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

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

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, businessName }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setProfileMsg({ type: "success", text: "Profile details successfully update ho gayi hain!" });
      } else {
        setProfileMsg({ type: "error", text: data.error || "Profile update karne me error aaya." });
      }
    } catch {
      setProfileMsg({ type: "error", text: "Network error. Dobara koshish karein." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 6) {
      setPasswordMsg({ type: "error", text: "Naya password kam se kam 6 characters ka hona chahiye." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "Naya password aur Confirm password match nahi kar rahe." });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPasswordMsg({ type: "success", text: "Password successfully badal diya gaya hai!" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPasswordMsg({ type: "error", text: data.error || "Password change nahi ho paya." });
      }
    } catch {
      setPasswordMsg({ type: "error", text: "Network error. Dobara koshish karein." });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#720E16]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <span className="text-xs uppercase tracking-[0.2em] text-[#720E16] font-bold">
          Account Settings
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#720E16] mt-0.5">
          Profile &amp; Password Settings
        </h1>
        <p className="text-sm text-stone-600 mt-1">
          Apni personal details aur account security yahan se manage karein.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Edit Card */}
        <form
          onSubmit={handleProfileSave}
          className="bg-[#FFFDF9] rounded-2xl p-6 sm:p-7 border border-[#D6A64B]/30 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-[#D6A64B]/20">
            <div className="w-10 h-10 rounded-xl bg-[#720E16] text-[#EBB95E] flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#720E16]">Personal Details</h2>
              <p className="text-xs text-stone-600">Naam, mobile number aur studio info</p>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 border ${
                profileMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-red-50 text-red-800 border-red-200"
              }`}
            >
              {profileMsg.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Aapka Naam
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                placeholder="e.g. Abhay Suneriya"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Email Address (Read-only)
              </label>
              <input
                type="email"
                disabled
                value={email}
                className="w-full px-4 py-3 rounded-xl bg-stone-100 border border-stone-200 text-stone-500 text-base cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                WhatsApp / Mobile Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                placeholder="e.g. 9826012345"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Parivar / Studio Name (Optional)
              </label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                placeholder="e.g. Suneriya Family / Studio"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full py-3.5 px-5 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-[#FFF3DA] font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#EBB95E]" />}
            <span>{savingProfile ? "Saving..." : "Save Profile Changes"}</span>
          </button>
        </form>

        {/* Password Change Card */}
        <form
          onSubmit={handlePasswordSave}
          className="bg-[#FFFDF9] rounded-2xl p-6 sm:p-7 border border-[#D6A64B]/30 shadow-xs space-y-5 flex flex-col justify-between"
        >
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-[#D6A64B]/20">
              <div className="w-10 h-10 rounded-xl bg-[#5A0A10] text-[#EBB95E] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#720E16]">Change Password</h2>
                <p className="text-xs text-stone-600">Account ko surakshit rakhein</p>
              </div>
            </div>

            {passwordMsg && (
              <div
                className={`p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-2 border ${
                  passwordMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-red-50 text-red-800 border-red-200"
                }`}
              >
                {passwordMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passwordMsg.text}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Purana (Current) Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                  placeholder="Current password dalein"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Naya (New) Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                  placeholder="Kam se kam 6 characters"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1.5">
                  Confirm Naya Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#D6A64B]/35 text-stone-900 text-base focus:outline-none focus:border-[#720E16]"
                  placeholder="Naya password dobara dalein"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:from-[#EDD08D] hover:to-[#DFB76C] text-[#42050D] font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            <span>{savingPassword ? "Updating..." : "Update Password"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

