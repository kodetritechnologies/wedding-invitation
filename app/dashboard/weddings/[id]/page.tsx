"use client";

import { useEffect, useState, use, Suspense } from "react";
import {
  CalendarHeart,
  Calendar,
  Clock,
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
  Sparkles,
  LayoutTemplate,
  Eye,
  Download,
} from "lucide-react";
import ShareInvitationButton from "@/components/dashboard/ShareInvitationButton";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";

interface EventItem {
  _id: string;
  eventType: string;
  title: string;
  date: string;
  startTime: string;
  endTime?: string;
  venueName: string;
  venueAddress?: string;
  mapUrl?: string;
  dressCode?: string;
}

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
  const [events, setEvents] = useState<EventItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [rsvpStats, setRsvpStats] = useState<RsvpStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [activeTab, setActiveTab] = useState<"itinerary" | "guests" | "template" | "settings">("itinerary");

  // Template State
  const [availableTemplates, setAvailableTemplates] = useState<any[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [templateContent, setTemplateContent] = useState<Record<string, any>>({});
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateSuccessMsg, setTemplateSuccessMsg] = useState("");
  const [previewIframeOpen, setPreviewIframeOpen] = useState(false);

  // Modals State
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  // New Event Form State
  const [eventTitle, setEventTitle] = useState("");
  const [eventType, setEventType] = useState("Haldi");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [venueName, setVenueName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [dressCode, setDressCode] = useState("");

  // New Guest Form State
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestHeadcount, setGuestHeadcount] = useState(1);

  const loadWeddingData = async () => {
    try {
      setLoading(true);
      const [resW, resG, resT, resO] = await Promise.all([
        fetch(`/api/customer/weddings/${weddingId}`),
        fetch(`/api/customer/weddings/${weddingId}/guests`),
        fetch("/api/templates"),
        fetch("/api/orders/my-orders"),
      ]);

      const dataW = await resW.json();
      const dataG = await resG.json();
      const dataT = await resT.json();
      const dataO = await resO.json();

      const currentTmplId = dataW.success
        ? String(dataW.wedding.templateId?._id || dataW.wedding.templateId || "")
        : "";

      if (dataW.success) {
        setWedding(dataW.wedding);
        setEvents(dataW.events || []);
        setRsvpStats(dataW.rsvpStats || null);

        setSelectedTemplateId(currentTmplId);
        setTemplateContent(dataW.wedding.templateContent || {});
      }

      if (dataG.success) {
        setGuests(dataG.guests || []);
      }

      if (dataT.success) {
        const paidOrders = dataO.success && Array.isArray(dataO.orders) ? dataO.orders : [];
        const purchasedIds = new Set(
          paidOrders.map((o: any) => String(o.templateId || "")).filter(Boolean)
        );
        const purchasedSlugs = new Set(
          paidOrders.map((o: any) => String(o.templateSlug || "").trim()).filter(Boolean)
        );

        const purchasedTemplates = (dataT.templates || []).filter(
          (tmpl: any) =>
            purchasedIds.has(String(tmpl._id)) ||
            purchasedSlugs.has(String(tmpl.slug || "").trim())
        );
        setAvailableTemplates(purchasedTemplates);
      }
    } catch (err) {
      console.error("Failed to load wedding details", err);
    } finally {
      setLoading(false);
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

  const handleSaveTemplateSettings = async () => {
    setSavingTemplate(true);
    setTemplateSuccessMsg("");
    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: selectedTemplateId || null,
          templateContent,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTemplateSuccessMsg("Template customization saved successfully!");
        setTimeout(() => setTemplateSuccessMsg(""), 4000);
        loadWeddingData();
      } else {
        alert(data.error || "Failed to save template personalization");
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: eventTitle,
          eventType,
          date: eventDate,
          startTime,
          venueName,
          mapUrl,
          dressCode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to add event");
      }

      setEventTitle("");
      setEventDate("");
      setStartTime("");
      setVenueName("");
      setMapUrl("");
      setDressCode("");
      setShowAddEventModal(false);
      loadWeddingData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error adding event";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm("Are you sure you want to delete this event?")) return;

    try {
      const res = await fetch(`/api/customer/weddings/${weddingId}/events/${eventId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        loadWeddingData();
      }
    } catch (err) {
      console.error("Delete event error", err);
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
      loadWeddingData();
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
        loadWeddingData();
      }
    } catch (err) {
      console.error("Delete guest error", err);
    }
  };

  if (loading || !wedding) {
    return (
      <div className="p-12 text-center text-sm text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin mx-auto text-rose-600 mb-2" />
        Loading wedding workspace...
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
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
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

            <div className="flex flex-wrap items-center gap-2.5">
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EADBCE] bg-[#FAF4EB]/60 hover:bg-[#FAF4EB] text-xs font-semibold text-stone-700 transition cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#D6A64B]" />}
                    <span>{copiedLink ? "Copied Link!" : "Copy Public URL"}</span>
                  </button>

                  <a
                    href={`/w/${wedding.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold border border-[#D6A64B]/60 shadow-sm transition"
                  >
                    <span>View Live Invitation</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#EBB95E]" />
                  </a>
                </>
              )}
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
        <button
          onClick={() => setActiveTab("itinerary")}
          className={`py-3 px-4 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === "itinerary"
              ? "border-[#6B0D14] text-[#6B0D14]"
              : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          <CalendarHeart className="w-4 h-4" />
          <span>Itinerary &amp; Functions ({events.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("guests")}
          className={`py-3 px-4 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === "guests"
              ? "border-[#6B0D14] text-[#6B0D14]"
              : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Guest List &amp; RSVPs ({guests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("template")}
          className={`py-3 px-4 sm:px-5 text-xs sm:text-sm font-semibold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === "template"
              ? "border-[#6B0D14] text-[#6B0D14]"
              : "border-transparent text-stone-500 hover:text-stone-900"
          }`}
        >
          <LayoutTemplate className="w-4 h-4" />
          <span>Website Template &amp; Theme</span>
        </button>
      </div>

      {/* TAB 1: ITINERARY & FUNCTIONS */}
      {activeTab === "itinerary" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#6B0D14]">Wedding Functions &amp; Events</h2>
            <button
              onClick={() => setShowAddEventModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5 text-[#EBB95E]" />
              <span>Add Function</span>
            </button>
          </div>

          {events.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EADBCE] p-10 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#FAF4EB] border border-[#EADBCE] flex items-center justify-center">
                <CalendarHeart className="w-5 h-5 text-[#D6A64B]" />
              </div>
              <p className="text-sm font-semibold text-stone-800">No functions added yet</p>
              <button
                onClick={() => setShowAddEventModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5 text-[#EBB95E]" />
                <span>Add First Function</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((ev) => (
                <div
                  key={ev._id}
                  className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs hover:shadow-md hover:border-[#D6A64B]/70 transition overflow-hidden flex flex-col justify-between"
                >
                  <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
                  <div className="p-5 space-y-3.5 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE]">
                          {ev.eventType}
                        </span>
                        <h3 className="font-semibold text-[#6B0D14] text-base mt-1.5">{ev.title}</h3>
                      </div>
                      <button
                        onClick={() => handleDeleteEvent(ev._id)}
                        className="text-stone-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                        title="Delete Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5 text-xs text-stone-600 bg-[#FAF4EB]/60 border border-[#EADBCE]/70 rounded-xl p-3">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                        <span className="font-medium text-stone-700">
                          {new Date(ev.date).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                        <span>{ev.startTime} {ev.endTime ? `- ${ev.endTime}` : ""}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                        <span>{ev.venueName}</span>
                      </p>
                      {ev.dressCode && (
                        <p className="flex items-center gap-2 text-[#6B0D14] font-medium pt-0.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>Dress Code: {ev.dressCode}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {ev.mapUrl && (
                    <div className="px-5 py-3 border-t border-[#EADBCE]/70 bg-[#FAF4EB]/40">
                      <a
                        href={ev.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#6B0D14] hover:underline inline-flex items-center gap-1.5 font-semibold"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#D6A64B]" />
                        <span>Open in Google Maps</span>
                        <ExternalLink className="w-3 h-3 text-[#D6A64B]" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GUEST LIST & RSVP */}
      {activeTab === "guests" && (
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
      )}

      {/* TAB 3: WEBSITE TEMPLATE & THEME */}
      {activeTab === "template" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#6B0D14] flex items-center gap-2">
              <LayoutTemplate className="w-5 h-5 text-[#D6A64B]" />
              <span>Website Theme &amp; Details</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewIframeOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FAF4EB] hover:bg-[#FCECEE] text-stone-800 border border-[#EADBCE] text-xs font-semibold rounded-full transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#D6A64B]" />
                <span>Live Preview</span>
              </button>

              <button
                type="button"
                disabled={savingTemplate}
                onClick={handleSaveTemplateSettings}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {savingTemplate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-[#EBB95E]" />}
                <span>Save Theme Settings</span>
              </button>
            </div>
          </div>

          {templateSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{templateSuccessMsg}</span>
            </div>
          )}

          {/* Step 1: Theme Selection Cards */}
          <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
            <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-[#6B0D14]">Choose Theme</div>
                <span className="text-[11px] text-stone-500">
                  {availableTemplates.length} theme{availableTemplates.length === 1 ? "" : "s"} available
                </span>
              </div>

              {availableTemplates.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#EADBCE] bg-[#FAF4EB]/40 py-10 px-4 text-center text-sm text-stone-500">
                  No purchased themes found. Purchase a template first to use it here.
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

                {/* Master Templates from Template Engine */}
                {availableTemplates.map((tmpl) => {
                  const isSelected = selectedTemplateId === tmpl._id;
                  return (
                    <div
                      key={tmpl._id}
                      onClick={() => setSelectedTemplateId(tmpl._id)}
                      className={`rounded-2xl overflow-hidden border-2 cursor-pointer transition-all flex flex-col justify-between group ${
                        isSelected
                          ? "border-[#6B0D14] shadow-md ring-2 ring-[#D6A64B]/30"
                          : "border-[#EADBCE] hover:border-[#D6A64B] hover:shadow-sm"
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-[#FAF4EB] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={tmpl.thumbnail || "/images/ganesh-cover.jpg"}
                          alt={tmpl.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />

                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[#6B0D14] text-[10px] font-bold uppercase shadow-xs">
                          {tmpl.category || "wedding"}
                        </span>
                        {isSelected && (
                          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-[#D6A64B] text-[#42050D] text-[10px] font-bold uppercase shadow-xs inline-flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Active
                          </span>
                        )}
                      </div>

                      <div className="p-4 bg-white flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-[#6B0D14] line-clamp-1">
                            {tmpl.name}
                          </div>
                          <p className="text-xs text-stone-500 mt-1 line-clamp-2 leading-relaxed">
                            {tmpl.description || "Interactive digital wedding invitation theme."}
                          </p>
                        </div>

                        <div
                          className={`w-full py-2 rounded-full text-center text-xs font-semibold transition ${
                            isSelected
                              ? "bg-[#6B0D14] text-[#FFF3DA]"
                              : "bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] group-hover:bg-[#6B0D14] group-hover:text-[#FFF3DA]"
                          }`}
                        >
                          {isSelected ? "Selected" : "Select Theme"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          </div>

          {/* Step 2: Dynamic Form Fields */}
          {(() => {
            const currentTmpl = availableTemplates.find((t) => t._id === selectedTemplateId);
            if (!currentTmpl || !currentTmpl.manifest?.customerFields?.length) {
              return null;
            }

            return (
              <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />

                <div className="px-5 sm:px-6 py-4 bg-[#FAF4EB]/60 border-b border-[#EADBCE] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#6B0D14] text-[#EBB95E] flex items-center justify-center shadow-xs">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-semibold text-[#6B0D14]">
                      Personalize Details
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white border border-[#EADBCE] text-[11px] font-medium text-stone-600">
                    {currentTmpl.name}
                  </span>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {currentTmpl.manifest.customerFields.map((field: any) => {
                      const currentVal =
                        templateContent[field.key] !== undefined
                          ? templateContent[field.key]
                          : field.key === "groomName"
                          ? wedding.groomName
                          : field.key === "brideName"
                          ? wedding.brideName
                          : field.key === "weddingDate"
                          ? wedding.weddingDate?.split("T")[0]
                          : field.key === "venue"
                          ? wedding.venue
                          : field.key === "city"
                          ? wedding.city
                          : field.key === "story"
                          ? wedding.story || ""
                          : field.key === "familyMessage"
                          ? wedding.familyMessage || ""
                          : field.defaultValue || "";

                      return (
                        <div
                          key={field.key}
                          className={field.type === "textarea" ? "md:col-span-2 space-y-1.5" : "space-y-1.5"}
                        >
                          <label className="block text-xs font-semibold text-stone-700">
                            {field.label} {field.required && <span className="text-[#6B0D14]">*</span>}
                          </label>

                          {field.type === "textarea" ? (
                            <textarea
                              rows={3}
                              value={currentVal}
                              placeholder={field.placeholder || `Enter ${field.label}...`}
                              onChange={(e) =>
                                setTemplateContent({
                                  ...templateContent,
                                  [field.key]: e.target.value,
                                })
                              }
                              className="w-full px-3.5 py-2.5 border border-[#EADBCE] bg-[#FAF4EB]/35 focus:bg-white rounded-xl text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
                            />
                          ) : (
                            <input
                              type={field.type === "date" ? "date" : field.type === "number" ? "number" : "text"}
                              value={currentVal}
                              placeholder={field.placeholder || `Enter ${field.label}...`}
                              onChange={(e) =>
                                setTemplateContent({
                                  ...templateContent,
                                  [field.key]: e.target.value,
                                })
                              }
                              className="w-full px-3.5 py-2.5 border border-[#EADBCE] bg-[#FAF4EB]/35 focus:bg-white rounded-xl text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#6B0D14]/15 focus:border-[#6B0D14] transition"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-[#EADBCE]/70 flex justify-end">
                    <button
                      type="button"
                      disabled={savingTemplate}
                      onClick={handleSaveTemplateSettings}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border-2 border-[#D6A64B]/60 shadow-md transition cursor-pointer disabled:opacity-50"
                    >
                      {savingTemplate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 text-[#EBB95E]" />}
                      <span>Save Personalized Details</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* PREVIEW IFRAME MODAL */}
      {previewIframeOpen && wedding && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col p-3 sm:p-6">
          <div className="bg-[#50080E] text-[#FDFBF7] rounded-t-2xl px-4 py-3 flex items-center justify-between border-b border-[#D6A64B]/30">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#D6A64B]" />
              <h3 className="text-base font-semibold text-[#FDF2D0]">
                Live Preview: {wedding.brideName} &amp; {wedding.groomName}&apos;s Card
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/api/public/wedding/${wedding.slug}/render`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-[#42050D] bg-gradient-to-r from-[#DFB76C] to-[#EDD08D] font-semibold px-3 py-1 rounded-full"
              >
                Open Fullscreen
              </a>
              <button
                onClick={() => setPreviewIframeOpen(false)}
                className="text-[#FDF2D0]/80 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 bg-stone-900 rounded-b-2xl overflow-hidden">
            <iframe
              src={`/api/public/wedding/${wedding.slug}/render`}
              className="w-full h-full border-0"
              title="Personalized Wedding Preview"
              sandbox="allow-scripts allow-same-origin"
            />
          </div>
        </div>
      )}

      {/* MODAL: ADD EVENT */}
      {showAddEventModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h2 className="text-lg font-bold text-gray-900">Add Wedding Function</h2>
              <button
                onClick={() => setShowAddEventModal(false)}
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

            <form onSubmit={handleCreateEvent} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Function Type
                  </label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="Haldi">Haldi</option>
                    <option value="Mehendi">Mehendi</option>
                    <option value="Sangeet">Sangeet</option>
                    <option value="Wedding">Wedding Ceremony</option>
                    <option value="Reception">Reception</option>
                    <option value="Engagement">Engagement</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Display Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Sangeet Night"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                    Start Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="e.g. 07:00 PM"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Venue Name *
                </label>
                <input
                  type="text"
                  required
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g. Lawn 1, Brilliant Convention Centre"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Google Maps URL
                </label>
                <input
                  type="url"
                  value={mapUrl}
                  onChange={(e) => setMapUrl(e.target.value)}
                  placeholder="https://maps.google.com/?q=..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
                  Dress Code (Optional)
                </label>
                <input
                  type="text"
                  value={dressCode}
                  onChange={(e) => setDressCode(e.target.value)}
                  placeholder="e.g. Traditional Yellow / Ethnic Indo-Western"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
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
                  <span>Save Function</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
