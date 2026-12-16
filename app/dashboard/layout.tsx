"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  CalendarHeart,
  LogOut,
  Heart,
  Loader2,
  Menu,
  X,
  UserCog,
  Receipt,
  Users,
  Send,
  Gift,
  Image as ImageIcon,
  Phone,
  Home,
  Sparkles,
  Bell,
  ChevronDown,
} from "lucide-react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
}

function NavLinks() {
  const pathname = usePathname();

  const navLinks = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/weddings", label: "My Wedding Cards", icon: CalendarHeart },
    { href: "/dashboard/guests", label: "Card Distribution", icon: Send },
    { href: "/dashboard/gallery", label: "Wedding Gallery", icon: ImageIcon },
    { href: "/dashboard/contacts", label: "Important Contacts", icon: Phone },
    { href: "/dashboard/family-guests", label: "Shagun Register", icon: Gift },
    { href: "/dashboard/orders", label: "Orders & Receipts", icon: Receipt },
    { href: "/dashboard/profile", label: "Profile", icon: UserCog },
  ];

  return (
    <nav className="p-4 space-y-1.5">
      {navLinks.map((link) => {
        const Icon = link.icon;
        const isActive =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
              isActive
                ? "bg-[#FDF7EB] text-[#6B0D14] font-bold shadow-xs"
                : "text-[#FFF3DA]/90 hover:bg-[#4A070C]/60 hover:text-[#EBB95E]"
            }`}
          >
            <Icon
              className={`w-4 h-4 ${
                isActive ? "text-[#6B0D14]" : "text-[#EBB95E]"
              }`}
            />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderTitle() {
  const pathname = usePathname();

  return (
    <h2 className="text-lg font-semibold text-gray-800">
      {pathname === "/dashboard"
        ? "My Wedding Overview"
        : pathname.startsWith("/dashboard/weddings")
        ? "Wedding Card & Guests"
        : "Wedding Portal"}
    </h2>
  );
}

function MobileMenuRouteReset({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    onCloseRef.current();
  }, [pathname]);
  return null;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    async function loadUser() {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_auth_token")
            : null;

        const headers: Record<string, string> = {};
        if (token) {
          headers["Authorization"] = `Bearer ${token}`;
        }

        const res = await fetch("/api/auth/me", {
          headers,
          credentials: "include",
        });

        if (!res.ok) {
          window.location.href = "/?login=true";
          return;
        }
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        } else {
          window.location.href = "/?login=true";
        }
      } catch {
        window.location.href = "/?login=true";
      } finally {
        setLoading(false);
      }
    }

    loadUser();
    const onProfileUpdated = () => loadUser();
    window.addEventListener("profile-updated", onProfileUpdated);
    return () => window.removeEventListener("profile-updated", onProfileUpdated);
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      localStorage.removeItem("shaadi_auth_token");
      localStorage.removeItem("token");
      router.push("/?login=true");
      router.refresh();
    } catch (err) {
      console.error("Logout error", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-rose-600" />
          <p className="text-sm text-gray-500 font-medium">Loading workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex bg-[#FAF6EE] text-stone-900 font-sans">
      <Suspense fallback={null}>
        <MobileMenuRouteReset onClose={closeMobileMenu} />
      </Suspense>
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Royal Maroon with Palace Artwork) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gradient-to-b from-[#6B0D14] via-[#5A0A10] to-[#4A070C] text-[#FFF8EA] border-r border-[#D6A64B]/25 flex flex-col justify-between shrink-0 overflow-hidden transform transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Subtle Palace Silhouette at Bottom */}
        <div
          className="absolute inset-x-0 bottom-0 h-44 pointer-events-none opacity-15 bg-no-repeat bg-bottom bg-contain"
          style={{ backgroundImage: "url('/assets/bg/footer-bg.webp')" }}
          aria-hidden="true"
        />

        <div className="relative z-10">
          {/* Brand */}
          <div className="relative h-20 flex items-center justify-center px-5 border-b border-[#D6A64B]/20">
            <Link href="/" className="flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/uploads/templates/footer-logo.webp"
                alt="Mangal Patrika"
                className="h-12 w-auto max-w-[170px] object-contain drop-shadow-[0_2px_10px_rgba(214,166,75,0.3)]"
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden absolute right-3 p-2 rounded-lg text-[#FFF3DA]/80 hover:bg-[#42050A] touch-target flex items-center justify-center"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links wrapped in Suspense */}
          <Suspense fallback={<div className="p-4 text-xs text-[#FFF3DA]/60">Loading nav...</div>}>
            <NavLinks />
          </Suspense>

          {/* Quick Public Links inside Sidebar */}
          <div className="px-3 pt-3 mt-2 border-t border-[#D6A64B]/15 space-y-1">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[#FFF3DA]/80 hover:bg-[#42050A] hover:text-[#EBB95E] transition"
            >
              <Home className="w-4 h-4 text-[#EBB95E]/80" />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/templates"
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-[#FFF3DA]/80 hover:bg-[#42050A] hover:text-[#EBB95E] transition"
            >
              <Sparkles className="w-4 h-4 text-[#EBB95E]/80" />
              <span>Browse Templates</span>
            </Link>
          </div>
        </div>

        {/* Logout */}
        <div className="p-4 relative z-10 pb-28">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-[#FFF3DA]/90 hover:text-[#EBB95E] hover:bg-[#4A070C]/60 border border-[#D6A64B]/30 transition cursor-pointer min-h-[44px]"
          >
            <LogOut className="w-3.5 h-3.5 text-[#EBB95E]" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Surface */}
      <main className="flex-1 min-w-0 overflow-y-auto flex flex-col justify-between bg-[#FAF6EE]">
        <div>
          <header className="h-16 bg-[#FAF6EE]/95 backdrop-blur-xs px-4 sm:px-8 flex items-center justify-between gap-3 sticky top-0 z-30">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#6B0D14] hover:bg-[#F3E6D3] touch-target flex items-center justify-center shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="hidden lg:block" />
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D6A64B]/50 bg-white/80 hover:bg-[#F3E6D3] text-[#6B0D14] text-xs font-bold transition shadow-2xs"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Home</span>
              </Link>
              <Link
                href="/dashboard/profile"
                className="p-2 rounded-full text-[#6B0D14] hover:bg-[#F3E6D3] transition relative"
                aria-label="Notifications & Profile"
              >
                <Bell className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard/profile"
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full hover:bg-[#F3E6D3] transition"
              >
                <span className="w-8 h-8 rounded-full overflow-hidden bg-[#6B0D14] text-[#FFF8EA] border border-[#D6A64B]/60 text-xs font-bold flex items-center justify-center shrink-0">
                  {user?.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatar} alt={user.name || "Profile"} className="w-full h-full object-cover" />
                  ) : (
                    (user?.name || "U").split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="hidden sm:inline text-sm font-semibold text-stone-800">
                  {user?.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-stone-500 hidden sm:inline" />
              </Link>
            </div>
          </header>

          {/* Thin Gold Ornamental Rule with Center Diamond */}
          <div className="px-4 sm:px-8 flex items-center gap-2" aria-hidden="true">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D6A64B]/50 to-[#D6A64B]" />
            <span className="w-2 h-2 rotate-45 bg-[#6B0D14] border border-[#D6A64B]" />
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D6A64B]/50 to-[#D6A64B]" />
          </div>

          <div className="p-4 sm:p-8 mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
