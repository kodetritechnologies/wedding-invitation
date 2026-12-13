"use client";

import { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Plus,
  Users,
  Share2,
  Trash2,
  Loader2,
  X,
  Download,
  Pencil,
} from "lucide-react";
import ShareInvitationButton from "@/components/dashboard/ShareInvitationButton";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";

interface GuestItem {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  inviteCode: string;
  rsvpStatus: "pending" | "attending" | "declined";
  attendeeCount: number;
  guestMessage?: string;
}

interface RsvpStats {
  totalGuests: number;
  attending: number;
  declined: number;
  pending: number;
  totalExpectedAttendees: number;
}

interface WeddingDetail {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  city: string;
  slug: string;
  status: "draft" | "published" | "archived";
  story?: string;
  familyMessage?: string;
  templateId?: any;
  templateContent?: Record<string, any>;
}

function WeddingDetailContent({ weddingId }: { weddingId: string }) {

  const [wedding, setWedding] = useState<WeddingDetail | null>(null);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [rsvpStats, setRsvpStats] = useState<RsvpStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingPdf, setSharingPdf] = useState(false);

  // Modals State
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  // New Guest Form State
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestHeadcount, setGuestHeadcount] = useState(1);

  const loadWeddingData = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setLoadError("");
      const resW = await fetch(`/api/customer/weddings/${weddingId}?includeGuests=1`);
      const dataW = await resW.json();

      if (resW.ok && dataW.success) {
        setWedding(dataW.wedding);
        setRsvpStats(dataW.rsvpStats || null);
        setGuests(dataW.guests || []);
      } else {
        setLoadError(dataW.error || "Wedding not found or unable to load.");
      }
    } catch (err) {
      console.error("Failed to load wedding details", err);
      setLoadError("Failed to load wedding details. Please try again.");
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    loadWeddingData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weddingId]);

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleTogglePublish = async () => {
    if (!wedding) return;
    const newStatus = wedding.status === "published" ? "draft" : "published";

    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setWedding({ ...wedding, status: newStatus });
      }
    } catch (err) {
      console.error("Status toggle error", err);
    }
  };

  const handleCreateGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}/guests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: guestName,
          phone: guestPhone,
          email: guestEmail,
          attendeeCount: guestHeadcount,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to add guest");
      }

      setGuestName("");
      setGuestPhone("");
      setGuestEmail("");
      setGuestHeadcount(1);
      setShowAddGuestModal(false);
      loadWeddingData(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error adding guest";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGuest = async (guestId: string) => {
    if (!confirm("Remove this guest from guest list?")) return;

    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}/guests/${guestId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        loadWeddingData(false);
      }
    } catch (err) {
      console.error("Delete guest error", err);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-rose-600 mb-2" />
        Loading wedding workspace...
      </div>
    );
  }

  if (loadError || !wedding) {
    return (
      <div className="bg-white rounded-2xl border border-[#EADBCE] p-8 text-center space-y-3 shadow-xs">
        <p className="text-sm font-semibold text-[#6B0D14]">
          {loadError || "Wedding not found"}
        </p>
        <Link
          href="/dashboard/weddings"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B0D14] text-[#FFF3DA] text-xs font-semibold hover:bg-[#5A0A10] transition"
        >
          Back to My Weddings
        </Link>
      </div>
    );
  }

  const publicUrl = typeof window !== "undefined" ? `${window.location.origin}/w/${wedding.slug}` : `/w/${wedding.slug}`;

  return (
    <div className="space-y-6 font-sans">
      {/* Wedding Header Card */}
      <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 xl:justify-end shrink-0">
                <h1 className="text-xl sm:text-2xl font-bold text-[#6B0D14] tracking-tight">
                  {wedding.brideName} &amp; {wedding.groomName}
                </h1>
                <button
                  onClick={handleTogglePublish}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition cursor-pointer ${
                    wedding.status === "published"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                      : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  ● {wedding.status}
                </button>
              </div>
              <div className="text-xs text-stone-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#D6A64B]" />
                  {new Date(wedding.weddingDate).toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D6A64B]" />
                  {wedding.venue}, {wedding.city}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:justify-end shrink-0">
              {typeof wedding.templateId === "object" && wedding.templateId?.format === "pdf" ? (
                <>
                  <button
                    type="button"
                    disabled={sharingPdf || downloadingPdf}
                    onClick={async () => {
                      setSharingPdf(true);
                      try {
                        await shareWeddingCardPdf(
                          `/api/public/wedding/${encodeURIComponent(wedding.slug)}/render`,
                          `${wedding.slug}-invitation.pdf`,
                          wedding.title || `${wedding.brideName} & ${wedding.groomName}`
                        );
                      } finally {
                        setSharingPdf(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    {sharingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>{sharingPdf ? "Preparing PDF..." : "Share PDF"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPdf || sharingPdf}
                    onClick={async () => {
                      setDownloadingPdf(true);
                      try {
                        await downloadWeddingCardPdf(
                          `/api/public/wedding/${encodeURIComponent(wedding.slug)}/render`,
                          `${wedding.slug}-invitation.pdf`
                        );
                      } finally {
                        setDownloadingPdf(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    {downloadingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{downloadingPdf ? "Generating PDF..." : "Download PDF"}</span>
                  </button>
                </>
              ) : (
                <>
                  <ShareInvitationButton
                    slug={wedding.slug}
                    title={wedding.title || `${wedding.brideName} & ${wedding.groomName}`}
                    variant="pill"
                  />

                  <button
                    onClick={() => handleCopyLink(publicUrl)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EADBCE] bg-[#FAF4EB]/60 hover:bg-[#FAF4EB] text-xs font-semibold text-stone-700 transition cursor-pointer whitespace-nowrap"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#D6A64B]" />}
                    <span>{copiedLink ? "Copied Link!" : "Copy Public URL"}</span>
                  </button>

                  <a
                    href={`/w/${wedding.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold border border-[#D6A64B]/60 shadow-sm transition whitespace-nowrap"
                  >
                    <span>View Live Invitation</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#EBB95E]" />
                  </a>
                </>
              )}
              <Link
                href={
                  typeof wedding.templateId === "object" && wedding.templateId?.slug
                    ? `/customize/${encodeURIComponent(wedding.templateId.slug)}`
                    : "/templates"
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#720E16]/35 bg-white hover:bg-[#FAF4EB] text-[#6B0D14] text-xs font-semibold transition whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Template</span>
              </Link>
            </div>
          </div>

          {/* Live RSVP Bar */}
          {rsvpStats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-4 border-t border-[#EADBCE]/70">
              <div className="bg-[#FAF4EB]/50 border border-[#EADBCE] rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#6B0D14] leading-tight">{rsvpStats.totalGuests}</p>
                <p className="text-[11px] font-medium text-stone-500 mt-0.5">Total Guests</p>
              </div>
              <div className="bg-[#FAF4EB]/50 border border-[#EADBCE] rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-emerald-700 leading-tight">{rsvpStats.attending}</p>
                <p className="text-[11px] font-medium text-stone-500 mt-0.5">Confirmed</p>
              </div>
              <div className="bg-[#FAF4EB]/50 border border-[#EADBCE] rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-[#6B0D14] leading-tight">{rsvpStats.totalExpectedAttendees}</p>
                <p className="text-[11px] font-medium text-stone-500 mt-0.5">Headcount</p>
              </div>
              <div className="bg-[#FAF4EB]/50 border border-[#EADBCE] rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-amber-700 leading-tight">{rsvpStats.pending}</p>
                <p className="text-[11px] font-medium text-stone-500 mt-0.5">Pending</p>
              </div>
              <div className="bg-[#FAF4EB]/50 border border-[#EADBCE] rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-bold text-rose-700 leading-tight">{rsvpStats.declined}</p>
                <p className="text-[11px] font-medium text-stone-500 mt-0.5">Declined</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-[#EADBCE] gap-1">
        <div className="py-3 px-4 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 border-[#6B0D14] text-[#6B0D14] flex items-center gap-2 whitespace-nowrap">
          <Users className="w-4 h-4" />
          <span>Guest List &amp; RSVPs ({guests.length})</span>
        </div>
      </div>

      {/* GUEST LIST & RSVP */}
      <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#6B0D14]">Invited Guests &amp; Headcount</h2>
            <button
              onClick={() => setShowAddGuestModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5 text-[#EBB95E]" />
              <span>Add Guest</span>
            </button>
          </div>

          {guests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EADBCE] p-8 text-center space-y-2 shadow-xs">
              <p className="text-sm font-semibold text-stone-700">No guests added yet</p>
              <p className="text-xs text-stone-500">
                Add guests to generate personalized invitation links with instant RSVP capture.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#EADBCE] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-stone-600">
                  <thead className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[#6B0D14] font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Guest Name</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4">RSVP Status</th>
                      <th className="py-3 px-4">Headcount</th>
                      <th className="py-3 px-4">Personal Link</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EADBCE]/60">
                    {guests.map((g) => {
                      const guestPersonalUrl = `${publicUrl}?guest=${g.inviteCode}`;

                      return (
                        <tr key={g._id} className="hover:bg-[#FAF4EB]/40 transition">
                          <td className="py-3 px-4 font-semibold text-stone-900">
                            {g.name}
                            {g.guestMessage && (
                              <p className="text-[10px] text-stone-400 font-normal italic mt-0.5">
                                &ldquo;{g.guestMessage}&rdquo;
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono">{g.phone || "-"}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                g.rsvpStatus === "attending"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : g.rsvpStatus === "declined"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {g.rsvpStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium text-stone-800">
                            {g.rsvpStatus === "attending" ? `${g.attendeeCount} attending` : "-"}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => handleCopyLink(guestPersonalUrl)}
                              className="inline-flex items-center gap-1 text-xs text-[#6B0D14] hover:text-[#4A070C] font-semibold cursor-pointer"
                            >
                              <Share2 className="w-3 h-3 text-[#D6A64B]" />
                              <span>Copy WhatsApp Invite</span>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleDeleteGuest(g._id)}
                              className="text-stone-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                              title="Remove Guest"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

      {/* MODAL: ADD GUEST */}
      {showAddGuestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">Add Guest</h2>
              <button
                onClick={() => setShowAddGuestModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {actionError}
              </div>
            )}

            <form onSubmit={handleCreateGuest} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Guest / Family Name *
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Sharma Family / Rajesh Verma"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Phone (WhatsApp)
                  </label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+91 98260 00000"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Default Headcount
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guestHeadcount}
                    onChange={(e) => setGuestHeadcount(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="guest@gmail.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddGuestModal(false)}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Save Guest</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function WeddingDetailWrapper({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  return <WeddingDetailContent weddingId={resolvedParams.id} />;
}

export default function WeddingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-rose-600 mb-2" />
          Loading wedding workspace...
        </div>
      }
    >
      <WeddingDetailWrapper params={params} />
    </Suspense>
  );
}
