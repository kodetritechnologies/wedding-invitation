"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Send,
  Eye,
  CheckCircle2,
  Utensils,
  BellRing,
  CalendarHeart,
  Receipt,
  MessageCircle,
  ArrowRight,
  Clock,
} from "lucide-react";

interface OverviewStats {
  totalGuests: number;
  cardsSent: number;
  viewed: number;
  rsvpConfirmed: number;
  expectedPlates: number;
  pendingReminders: number;
  activeFunctions: number;
  totalOrders: number;
}

interface ActivityItem {
  id: string;
  type: "viewed" | "rsvp" | "shared";
  guestName: string;
  timestamp: string;
  detail: string;
}

interface ReminderItem {
  _id: string;
  name: string;
  phone?: string;
  inviteCode: string;
  weddingSlug: string;
  coupleNames: string;
  status: string;
}

export default function OverviewTrackingSection() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);

  useEffect(() => {
    fetch("/api/customer/overview", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data?.success) {
          setStats(data.stats);
          setActivities(data.recentActivity || []);
          setReminders(data.pendingReminders || []);
        }
      })
      .catch(() => null);
  }, []);

  if (!stats) return null;

  const statCards = [
    {
      label: "Total Guests",
      value: stats.totalGuests,
      icon: Users,
      color: "text-[#720E16]",
      bg: "bg-[#720E16]/10",
    },
    {
      label: "Cards Sent",
      value: stats.cardsSent,
      icon: Send,
      color: "text-amber-700",
      bg: "bg-amber-100/70",
    },
    {
      label: "Viewed",
      value: stats.viewed,
      icon: Eye,
      color: "text-emerald-700",
      bg: "bg-emerald-100/70",
    },
    {
      label: "RSVP Confirmed",
      value: stats.rsvpConfirmed,
      icon: CheckCircle2,
      color: "text-purple-700",
      bg: "bg-purple-100/70",
    },
    {
      label: "Expected Plates",
      value: stats.expectedPlates,
      icon: Utensils,
      color: "text-orange-700",
      bg: "bg-orange-100/70",
    },
    {
      label: "Pending Reminders",
      value: stats.pendingReminders,
      icon: BellRing,
      color: "text-rose-700",
      bg: "bg-rose-100/70",
    },
    {
      label: "Active Functions",
      value: stats.activeFunctions,
      icon: CalendarHeart,
      color: "text-indigo-700",
      bg: "bg-indigo-100/70",
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      icon: Receipt,
      color: "text-stone-700",
      bg: "bg-stone-100",
    },
  ];

  const sendReminder = (r: ReminderItem) => {
    const link =
      typeof window !== "undefined" && r.weddingSlug
        ? `${window.location.origin}/w/${r.weddingSlug}?guest=${r.inviteCode}`
        : "";
    const text = `Namaste ${r.name} ji! ✨\n${r.coupleNames} ki shaadi me aapka intezaar rahega. Apna digital card yahan dekhein:\n${link}`;
    const cleanPhone = (r.phone || "").replace(/\D/g, "");
    const phoneParam =
      cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const url = phoneParam
      ? `https://wa.me/${phoneParam}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      {/* 8 Tracking Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-2xs flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-semibold text-stone-500">
                  {c.label}
                </p>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {c.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl ${c.bg} flex items-center justify-center shrink-0`}
              >
                <Icon className={`w-5 h-5 ${c.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity Feed + Pending Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Activity Feed */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#2A1715]">
              Recent Activity
            </h3>
            <Link
              href="/dashboard/guests"
              className="text-xs font-bold text-[#720E16] hover:underline inline-flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-stone-500 py-4">
              No recent activity yet. Views, shares, and RSVPs will appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {activities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-3 text-sm border-b border-stone-100 pb-2.5 last:border-0 last:pb-0"
                >
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-stone-900">
                        {a.guestName}
                      </p>
                      <p className="text-xs text-stone-500">{a.detail}</p>
                    </div>
                  </div>
                  <span className="text-[11px] text-stone-400 shrink-0">
                    {new Date(a.timestamp).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Reminders */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#2A1715]">
              Pending Reminders ({stats.pendingReminders})
            </h3>
            <Link
              href="/dashboard/guests"
              className="text-xs font-bold text-[#720E16] hover:underline inline-flex items-center gap-1"
            >
              <span>Bulk Remind</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {reminders.length === 0 ? (
            <p className="text-xs text-emerald-700 py-4">
              All guests have viewed the invitation! 🎉
            </p>
          ) : (
            <div className="space-y-2.5">
              {reminders.map((r) => (
                <div
                  key={r._id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#FAF6EE]/70 border border-stone-200/60"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">
                      {r.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      {r.phone || "No phone"} •{" "}
                      {r.status === "not_sent" ? "Not Sent" : "Not Viewed Yet"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendReminder(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Remind</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

