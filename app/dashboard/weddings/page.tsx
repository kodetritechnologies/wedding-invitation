"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarHeart,
  Plus,
  Calendar,
  MapPin,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Download,
  Loader2,
  Share2,
  Sparkles,
  Rocket,
  Pencil,
  QrCode,
  X,
  Upload,
} from "lucide-react";
import ShareInvitationButton from "@/components/dashboard/ShareInvitationButton";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";
import { compressImageToDataUrl } from "@/lib/draftStorage";
import { notify } from "@/lib/toast";

interface WeddingItem {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  city: string;
  slug: string;
  status: string;
  settings?: {
    allowPublicRsvp?: boolean;
    showHeadcount?: boolean;
    notifyOnRsvp?: boolean;
    shagunEnabled?: boolean;
    shagunQrUrl?: string;
    shagunUpiId?: string;
    shagunLabel?: string;
  };
  clientId?: {
    name: string;
  };
  templateId?: {
    _id?: string;
    name?: string;
    slug?: string;
    format?: string;
  } | string;
}

interface PurchasedTemplateItem {
  _id: string;
  orderId?: string;
  templateSlug: string;
  templateTitle?: string;
  format?: string;
  createdAt?: string;
}

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function DashboardWeddingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);

  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [purchasedTemplates, setPurchasedTemplates] = useState<PurchasedTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [sharingPdfId, setSharingPdfId] = useState<string | null>(null);
  const [togglingShagunId, setTogglingShagunId] = useState<string | null>(null);
  const [shagunModalWedding, setShagunModalWedding] = useState<WeddingItem | null>(null);
  const [shagunForm, setShagunForm] = useState({
    shagunEnabled: false,
    shagunQrUrl: "",
    shagunUpiId: "",
    shagunLabel: "Shagun & Blessings",
  });
  const [savingShagun, setSavingShagun] = useState(false);
  const [defaultShagun, setDefaultShagun] = useState({
    qrUrl: "",
    upiId: "",
    label: "Shagun & Blessings",
  });
  const [customerDefaultShagun, setCustomerDefaultShagun] = useState({
    qrUrl: "",
    upiId: "",
    label: "Shagun & Blessings",
  });
  const [defaultShagunModalOpen, setDefaultShagunModalOpen] = useState(false);
  const [defaultShagunForm, setDefaultShagunForm] = useState({
    qrUrl: "",
    upiId: "",
    label: "Shagun & Blessings",
  });
  const [savingDefaultShagun, setSavingDefaultShagun] = useState(false);
  const [saveAsDefaultInModal, setSaveAsDefaultInModal] = useState(false);

  const openShagunModal = (w: WeddingItem, forceEnable = false) => {
    setShagunModalWedding(w);
    setSaveAsDefaultInModal(false);
    setShagunForm({
      shagunEnabled: forceEnable ? true : Boolean(w.settings?.shagunEnabled),
      shagunQrUrl: w.settings?.shagunQrUrl || "",
      shagunUpiId: w.settings?.shagunUpiId || "",
      shagunLabel: w.settings?.shagunLabel || defaultShagun.label || "Shagun & Blessings",
    });
  };

  const openDefaultShagunModal = () => {
    setDefaultShagunForm({
      qrUrl: customerDefaultShagun.qrUrl || "",
      upiId: customerDefaultShagun.upiId || "",
      label: customerDefaultShagun.label || "Shagun & Blessings",
    });
    setDefaultShagunModalOpen(true);
  };

  const handleToggleShagun = async (w: WeddingItem) => {
    const nextEnabled = !w.settings?.shagunEnabled;
    const hasWeddingPayment = Boolean(w.settings?.shagunQrUrl || w.settings?.shagunUpiId);
    const hasDefaultPayment = Boolean(defaultShagun.qrUrl || defaultShagun.upiId);
    const hasPaymentInfo = hasWeddingPayment || hasDefaultPayment;
    if (nextEnabled && !hasPaymentInfo) {
      openShagunModal(w, true);
      return;
    }

    try {
      setTogglingShagunId(w._id);
      const nextSettings = {
        allowPublicRsvp: w.settings?.allowPublicRsvp ?? true,
        showHeadcount: w.settings?.showHeadcount ?? true,
        notifyOnRsvp: w.settings?.notifyOnRsvp ?? true,
        ...(w.settings || {}),
        shagunEnabled: nextEnabled,
      };
      const res = await fetch(`/api/customer/weddings/${w._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ settings: nextSettings }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        notify.error(data.error || "Shagun setting update nahi ho payi");
        return;
      }
      setWeddings((prev) =>
        prev.map((item) => (item._id === w._id ? { ...item, settings: nextSettings } : item))
      );
      notify.success(`Shagun ${nextEnabled ? "ON" : "OFF"} kar diya gaya`);
    } catch {
      notify.error("Shagun setting update nahi ho payi");
    } finally {
      setTogglingShagunId(null);
    }
  };

  const handleShagunQrUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 600, 0.85);
    if (dataUrl) {
      setShagunForm((prev) => ({ ...prev, shagunQrUrl: dataUrl }));
    }
  };

  const handleSaveShagunModal = async () => {
    if (!shagunModalWedding) return;
    try {
      setSavingShagun(true);
      const nextSettings = {
        allowPublicRsvp: shagunModalWedding.settings?.allowPublicRsvp ?? true,
        showHeadcount: shagunModalWedding.settings?.showHeadcount ?? true,
        notifyOnRsvp: shagunModalWedding.settings?.notifyOnRsvp ?? true,
        ...(shagunModalWedding.settings || {}),
        ...shagunForm,
      };
      const res = await fetch(`/api/customer/weddings/${shagunModalWedding._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ settings: nextSettings }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        notify.error(data.error || "Shagun settings save nahi ho payi");
        return;
      }
      if (
        saveAsDefaultInModal &&
        (shagunForm.shagunQrUrl.trim() || shagunForm.shagunUpiId.trim())
      ) {
        const resDef = await fetch("/api/customer/shagun-default", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            qrUrl: shagunForm.shagunQrUrl.trim(),
            upiId: shagunForm.shagunUpiId.trim(),
            label: shagunForm.shagunLabel.trim() || "Shagun & Blessings",
          }),
        });
        const dataDef = await resDef.json().catch(() => ({}));
        if (resDef.ok && dataDef.success && dataDef.customerDefault) {
          setCustomerDefaultShagun(dataDef.customerDefault);
          setDefaultShagun(dataDef.customerDefault);
        }
      }

      setWeddings((prev) =>
        prev.map((item) =>
          item._id === shagunModalWedding._id ? { ...item, settings: nextSettings } : item
        )
      );
      notify.success(
        saveAsDefaultInModal
          ? "Shagun QR save ho gayi & default set ho gaya"
          : "Shagun QR settings save ho gayi"
      );
      setShagunModalWedding(null);
    } catch {
      notify.error("Shagun settings save nahi ho payi");
    } finally {
      setSavingShagun(false);
    }
  };

  const handleDefaultShagunQrUpload = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file, 600, 0.85);
    if (dataUrl) {
      setDefaultShagunForm((prev) => ({ ...prev, qrUrl: dataUrl }));
    }
  };

  const handleSaveDefaultShagun = async (clear = false) => {
    try {
      setSavingDefaultShagun(true);
      const payload = clear
        ? { qrUrl: "", upiId: "", label: "Shagun & Blessings" }
        : {
            qrUrl: defaultShagunForm.qrUrl.trim(),
            upiId: defaultShagunForm.upiId.trim(),
            label: defaultShagunForm.label.trim() || "Shagun & Blessings",
          };
      const res = await fetch("/api/customer/shagun-default", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        notify.error(data.error || "Default Shagun save nahi ho paya");
        return;
      }
      const savedCust = data.customerDefault || payload;
      setCustomerDefaultShagun(savedCust);
      // Reload effective default (in case site fallback exists when cleared)
      const resGet = await fetch("/api/customer/shagun-default", { credentials: "include" });
      const dataGet = await resGet.json().catch(() => ({}));
      if (resGet.ok && dataGet.success && dataGet.effectiveDefault) {
        setDefaultShagun(dataGet.effectiveDefault);
      } else {
        setDefaultShagun(savedCust);
      }
      notify.success(clear ? "Custom default QR clear ho gaya" : "Default Shagun QR save ho gaya");
      setDefaultShagunModalOpen(false);
    } catch {
      notify.error("Default Shagun save nahi ho paya");
    } finally {
      setSavingDefaultShagun(false);
    }
  };
  const [publishingSlug, setPublishingSlug] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const loadData = async (targetPage = page) => {
    try {
      setLoading(true);
      const [resW, resO, resDef] = await Promise.all([
        fetch(`/api/customer/weddings?page=${targetPage}&limit=10`, { credentials: "include" }),
        fetch("/api/orders/my-orders", { credentials: "include" }),
        fetch("/api/customer/shagun-default", { credentials: "include" }),
      ]);
      const dataW = await resW.json();
      const dataO = resO.ok ? await resO.json() : null;
      const dataDef = resDef.ok ? await resDef.json() : null;

      if (dataDef?.success) {
        if (dataDef.customerDefault) setCustomerDefaultShagun(dataDef.customerDefault);
        if (dataDef.effectiveDefault) setDefaultShagun(dataDef.effectiveDefault);
      }

      const loadedWeddings: WeddingItem[] = dataW.success ? dataW.weddings || [] : [];
      if (dataW.success) {
        setWeddings(loadedWeddings);
        if (dataW.pagination) {
          setPage(dataW.pagination.page);
          setTotalPages(dataW.pagination.totalPages);
          setTotalRecords(dataW.pagination.total);
        }
      }

      if (dataO?.success && Array.isArray(dataO.orders)) {
        const publishedTemplateSlugs = new Set(
          loadedWeddings
            .map((w) => (typeof w.templateId === "object" ? w.templateId?.slug : undefined))
            .filter(Boolean) as string[]
        );
        const seen = new Set<string>();
        const unpublished: PurchasedTemplateItem[] = [];
        for (const ord of dataO.orders) {
          const slug = String(ord.templateSlug || "").trim();
          if (
            ord.status === "paid" &&
            slug &&
            !publishedTemplateSlugs.has(slug) &&
            !seen.has(slug)
          ) {
            seen.add(slug);
            unpublished.push({
              _id: ord._id,
              orderId: ord.orderId || ord.orderNumber,
              templateSlug: slug,
              templateTitle: ord.templateTitle,
              format: ord.format,
              createdAt: ord.createdAt,
            });
          }
        }
        setPurchasedTemplates(unpublished);
      }
    } catch (err) {
      console.error("Failed to load weddings", err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickPublish = async (item: PurchasedTemplateItem) => {
    const slug = item.templateSlug;
    setPublishNotice(null);

    let draft: Record<string, any> | null = null;
    try {
      const raw =
        localStorage.getItem(`mangal_draft_${slug}`) ||
        localStorage.getItem(`shaadi_draft_${slug}`);
      if (raw) draft = JSON.parse(raw);
    } catch {
      draft = null;
    }

    const dyn = draft?.dynamicFieldsData || {};
    const groomName = String(draft?.basicInfo?.groomName || dyn.groomName || dyn.groom_name || "").trim();
    const brideName = String(draft?.basicInfo?.brideName || dyn.brideName || dyn.bride_name || "").trim();

    if (!groomName || !brideName) {
      window.location.href = `/customize/${encodeURIComponent(slug)}`;
      return;
    }

    setPublishingSlug(slug);
    try {
      const res = await fetch("/api/orders/publish-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          templateSlug: slug,
          customerData: {
            ...dyn,
            groomName,
            brideName,
            groom_name: groomName,
            bride_name: brideName,
            side: draft?.basicInfo?.side || "groom",
            hashtag: draft?.basicInfo?.weddingHashtag || "",
            events: Array.isArray(draft?.eventsList) ? draft.eventsList : [],
            rsvp: draft?.rsvpInfo || {},
            parents: draft?.parentsInfo || {},
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPublishNotice(`${item.templateTitle || slug} published successfully!`);
        await loadData(1);
      } else {
        setPublishNotice(data.error || "Please customize your card details before publishing.");
      }
    } catch {
      setPublishNotice("Failed to publish. Please try from Customize & Publish.");
    } finally {
      setPublishingSlug(null);
    }
  };

  useEffect(() => {
    loadData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    router.replace(qs ? `/dashboard/weddings?${qs}` : "/dashboard/weddings", { scroll: false });
  }, [page, router]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadData(newPage);
    }
  };

  const startRecord = totalRecords > 0 ? (page - 1) * 10 + 1 : 0;
  const endRecord = Math.min(page * 10, totalRecords);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#6B0D14] tracking-tight">
            My Wedding Cards
          </h1>
          <div className="hidden sm:block h-[1.5px] w-16 bg-gradient-to-r from-[#D6A64B] to-transparent" />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={openDefaultShagunModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FFFDF9] hover:bg-[#FAF4EB] text-[#6B0D14] font-semibold text-xs sm:text-sm rounded-full border border-[#D6A64B]/70 shadow-xs transition cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#6B0D14]" />
            <span>Default Shagun QR</span>
            {(defaultShagun.qrUrl || defaultShagun.upiId) && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" title="Default QR/UPI active" />
            )}
          </button>
          <Link
            href="/templates"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] font-semibold text-xs sm:text-sm rounded-full border-2 border-[#D6A64B]/60 shadow-md transition"
          >
            <Plus className="w-4 h-4 text-[#EBB95E]" />
            <span>Create Wedding Card</span>
          </Link>
        </div>
      </div>

      {/* Purchased Templates Ready to Publish */}
      {!loading && purchasedTemplates.length > 0 && (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#D6A64B]/45 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#720E16]">
                <Sparkles className="w-3.5 h-3.5 text-[#D6A64B]" />
                Purchased Templates
              </span>
              <h2 className="text-base sm:text-lg font-semibold text-[#6B0D14]">
                Ready to Customize &amp; Publish ({purchasedTemplates.length})
              </h2>
            </div>
            {publishNotice && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                {publishNotice}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {purchasedTemplates.map((item) => {
              const fmt = (item.format || "website").toLowerCase();
              const isPublishing = publishingSlug === item.templateSlug;
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl border border-[#EADBCE] p-4 flex flex-col justify-between gap-4 hover:border-[#D6A64B]/70 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base text-[#6B0D14] line-clamp-1">
                        {item.templateTitle || item.templateSlug}
                      </h3>
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {item.orderId ? `Order: ${item.orderId}` : "Paid Template"}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] shrink-0">
                      {fmt}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/customize/${encodeURIComponent(item.templateSlug)}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border border-[#720E16]/35 text-[#720E16] hover:bg-[#FAF4EB] text-xs font-semibold transition whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Customize</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isPublishing}
                      onClick={() => handleQuickPublish(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-[#FFF3DA] text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isPublishing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Rocket className="w-3.5 h-3.5 text-[#EBB95E]" />
                      )}
                      <span>{isPublishing ? "Publishing..." : "Publish Now"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-stone-500">Loading wedding cards...</div>
      ) : weddings.length === 0 && purchasedTemplates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-12 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] mx-auto flex items-center justify-center">
            <CalendarHeart className="w-6 h-6 text-[#D6A64B]" />
          </div>
          <p className="text-sm font-semibold text-stone-800">No wedding cards yet</p>
        </div>
      ) : weddings.length > 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3.5 px-4">Couple</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Wedding Date</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Shagun QR</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {weddings.map((w) => {
                  const formattedDate = new Date(w.weddingDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });
                  const templateFormat = (
                    (typeof w.templateId === "object" && w.templateId?.format) ||
                    "website"
                  ).toLowerCase();
                  const isPdf = templateFormat === "pdf";

                  return (
                    <tr key={w._id} className="hover:bg-[#FAF4EB]/40 transition">
                      <td className="py-3.5 px-4">
                        <div className="min-w-[170px]">
                          <span className="font-semibold text-[#6B0D14] text-xs sm:text-sm block">
                            {w.brideName} &amp; {w.groomName}
                          </span>
                          {w.clientId?.name && (
                            <span className="text-[11px] text-stone-500">
                              Family: {w.clientId.name}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
                            templateFormat === "pdf"
                              ? "bg-rose-50 text-[#6B0D14] border-rose-200"
                              : templateFormat === "video"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-[#FAF4EB] text-stone-700 border-[#EADBCE]"
                          }`}
                        >
                          {templateFormat}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-stone-700 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>{formattedDate}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-stone-600">
                        <span className="inline-flex items-center gap-1.5 min-w-[150px]">
                          <MapPin className="w-3.5 h-3.5 text-[#D6A64B] shrink-0" />
                          <span>
                            {w.venue}, {w.city}
                          </span>
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full ${
                            w.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(w.settings?.shagunEnabled)}
                            disabled={togglingShagunId === w._id}
                            onClick={() => handleToggleShagun(w)}
                            title={w.settings?.shagunEnabled ? "Turn OFF Shagun" : "Turn ON Shagun"}
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                              w.settings?.shagunEnabled ? "bg-emerald-600" : "bg-stone-300"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform shadow-xs ${
                                w.settings?.shagunEnabled ? "translate-x-4.5" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => openShagunModal(w)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#D6A64B]/60 bg-[#FAF4EB] hover:bg-[#F5EBD8] text-[#6B0D14] text-[11px] font-semibold transition cursor-pointer"
                            title="Configure Shagun QR / UPI"
                          >
                            <QrCode className="w-3 h-3 text-[#6B0D14]" />
                            <span>
                              {w.settings?.shagunQrUrl || w.settings?.shagunUpiId
                                ? "Custom"
                                : defaultShagun.qrUrl || defaultShagun.upiId
                                ? "Default"
                                : "QR"}
                            </span>
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-3">
                          {isPdf ? (
                            <>
                              <button
                                type="button"
                                disabled={sharingPdfId === w._id}
                                onClick={async () => {
                                  setSharingPdfId(w._id);
                                  try {
                                    await shareWeddingCardPdf(
                                      `/api/public/wedding/${encodeURIComponent(w.slug)}/render`,
                                      `${w.slug}-invitation.pdf`,
                                      w.title || `${w.brideName} & ${w.groomName}`
                                    );
                                  } finally {
                                    setSharingPdfId(null);
                                  }
                                }}
                                title="Share PDF"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                              >
                                {sharingPdfId === w._id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Share2 className="w-3 h-3" />
                                )}
                                <span>{sharingPdfId === w._id ? "Preparing..." : "Share PDF"}</span>
                              </button>
                              <button
                                type="button"
                                disabled={downloadingPdfId === w._id}
                                onClick={async () => {
                                  setDownloadingPdfId(w._id);
                                  try {
                                    await downloadWeddingCardPdf(
                                      `/api/public/wedding/${encodeURIComponent(w.slug)}/render`,
                                      `${w.slug}-invitation.pdf`
                                    );
                                  } finally {
                                    setDownloadingPdfId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60"
                              >
                                {downloadingPdfId === w._id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Download className="w-3 h-3" />
                                )}
                                <span>{downloadingPdfId === w._id ? "Generating..." : "Download PDF"}</span>
                              </button>
                            </>
                          ) : (
                            <>
                              <ShareInvitationButton
                                slug={w.slug}
                                title={w.title || `${w.brideName} & ${w.groomName}`}
                                variant="icon"
                              />
                              <a
                                href={`/w/${w.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-medium text-stone-600 hover:text-[#6B0D14] inline-flex items-center gap-1 transition"
                              >
                                <span>View</span>
                                <ExternalLink className="w-3.5 h-3.5 text-[#D6A64B]" />
                              </a>
                            </>
                          )}

                          <Link
                            href={`/dashboard/weddings/${w._id}`}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold rounded-full border border-[#D6A64B]/50 shadow-xs transition"
                          >
                            <span>Manage Hub</span>
                            <ChevronRight className="w-3.5 h-3.5 text-[#EBB95E]" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex items-center justify-between text-xs text-gray-500 shadow-xs">
          <span>
            Showing <span className="font-semibold text-gray-800">{startRecord}</span> to{" "}
            <span className="font-semibold text-gray-800">{endRecord}</span> of{" "}
            <span className="font-semibold text-gray-800">{totalRecords}</span> wedding cards
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            <span className="px-2 font-medium text-gray-700">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition text-xs font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {shagunModalWedding && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFFDF9] border border-[#D6A64B]/60 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#6B0D14]">Shagun QR &amp; Payment</h3>
                <p className="text-xs text-stone-500">
                  {shagunModalWedding.brideName} &amp; {shagunModalWedding.groomName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShagunModalWedding(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-[#6B0D14] hover:bg-[#FAF4EB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF4EB] border border-[#EADBCE]">
              <div>
                <p className="text-xs font-semibold text-[#6B0D14]">Enable Shagun on Card</p>
                <p className="text-[11px] text-stone-500">
                  Card ke last me QR code section dikhega
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={shagunForm.shagunEnabled}
                onClick={() =>
                  setShagunForm((prev) => ({ ...prev, shagunEnabled: !prev.shagunEnabled }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  shagunForm.shagunEnabled ? "bg-emerald-600" : "bg-stone-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-xs ${
                    shagunForm.shagunEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Section Heading
              </label>
              <input
                type="text"
                value={shagunForm.shagunLabel}
                onChange={(e) =>
                  setShagunForm((prev) => ({ ...prev, shagunLabel: e.target.value }))
                }
                placeholder="Shagun & Blessings"
                className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                UPI ID <span className="text-stone-400 font-normal">(QR na ho to auto QR banega)</span>
              </label>
              <input
                type="text"
                value={shagunForm.shagunUpiId}
                onChange={(e) =>
                  setShagunForm((prev) => ({ ...prev, shagunUpiId: e.target.value }))
                }
                placeholder="e.g. rahulsharma@okaxis"
                className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                QR Code Image <span className="text-stone-400 font-normal">(Upload ya URL paste karein)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={shagunForm.shagunQrUrl}
                  onChange={(e) =>
                    setShagunForm((prev) => ({ ...prev, shagunQrUrl: e.target.value }))
                  }
                  placeholder="https://... ya QR upload karein"
                  className="flex-1 px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF4EB] hover:bg-[#F3E7D2] border border-[#D6A64B]/60 text-xs font-semibold text-[#6B0D14] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleShagunQrUpload(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              {shagunForm.shagunQrUrl && (
                <div className="mt-2 flex items-center gap-3 p-2 rounded-xl bg-[#FAF4EB] border border-[#EADBCE]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={shagunForm.shagunQrUrl}
                    alt="QR Preview"
                    className="w-14 h-14 object-contain rounded bg-white p-1 border border-[#EADBCE]"
                  />
                  <button
                    type="button"
                    onClick={() => setShagunForm((prev) => ({ ...prev, shagunQrUrl: "" }))}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Remove QR
                  </button>
                </div>
              )}
            </div>

            {!shagunForm.shagunQrUrl &&
              !shagunForm.shagunUpiId &&
              (defaultShagun.qrUrl || defaultShagun.upiId) && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
                  {defaultShagun.qrUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={defaultShagun.qrUrl}
                      alt="Default QR"
                      className="w-11 h-11 object-contain rounded bg-white p-1 border border-emerald-200 shrink-0"
                    />
                  )}
                  <div className="text-[11px] text-emerald-900 min-w-0">
                    <p className="font-semibold">Default Shagun QR / UPI Active</p>
                    <p className="text-emerald-700 truncate">
                      {defaultShagun.upiId
                        ? `UPI: ${defaultShagun.upiId}`
                        : "Uploaded default QR use hoga"}
                    </p>
                    <p className="text-emerald-700/90">
                      Is card me alag rakhna ho to upar naya QR/UPI dalein.
                    </p>
                  </div>
                </div>
              )}

            {(shagunForm.shagunQrUrl || shagunForm.shagunUpiId) && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveAsDefaultInModal}
                    onChange={(e) => setSaveAsDefaultInModal(e.target.checked)}
                    className="rounded border-[#D6A64B] text-[#6B0D14] focus:ring-[#6B0D14]"
                  />
                  <span>Save as Default for all cards</span>
                </label>
                {(defaultShagun.qrUrl || defaultShagun.upiId) && (
                  <button
                    type="button"
                    onClick={() =>
                      setShagunForm((prev) => ({
                        ...prev,
                        shagunQrUrl: "",
                        shagunUpiId: "",
                      }))
                    }
                    className="text-[11px] font-semibold text-[#6B0D14] hover:underline cursor-pointer shrink-0"
                  >
                    Use Default
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShagunModalWedding(null)}
                className="px-4 py-2 rounded-full border border-[#EADBCE] text-xs font-semibold text-stone-600 hover:bg-[#FAF4EB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveShagunModal}
                disabled={savingShagun}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold border border-[#D6A64B]/60 cursor-pointer disabled:opacity-50"
              >
                {savingShagun && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Shagun</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {defaultShagunModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFFDF9] border border-[#D6A64B]/60 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#6B0D14]">Default Shagun QR &amp; UPI</h3>
                <p className="text-xs text-stone-500">
                  Ek baar upload karein — sabhi cards me automatic use hoga
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDefaultShagunModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-[#6B0D14] hover:bg-[#FAF4EB] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Default Section Heading
              </label>
              <input
                type="text"
                value={defaultShagunForm.label}
                onChange={(e) =>
                  setDefaultShagunForm((prev) => ({ ...prev, label: e.target.value }))
                }
                placeholder="Shagun & Blessings"
                className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Default UPI ID{" "}
                <span className="text-stone-400 font-normal">(QR na ho to auto QR banega)</span>
              </label>
              <input
                type="text"
                value={defaultShagunForm.upiId}
                onChange={(e) =>
                  setDefaultShagunForm((prev) => ({ ...prev, upiId: e.target.value }))
                }
                placeholder="e.g. rahulsharma@okaxis"
                className="w-full px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Default QR Code Image{" "}
                <span className="text-stone-400 font-normal">(Upload ya URL paste karein)</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={defaultShagunForm.qrUrl}
                  onChange={(e) =>
                    setDefaultShagunForm((prev) => ({ ...prev, qrUrl: e.target.value }))
                  }
                  placeholder="https://... ya QR upload karein"
                  className="flex-1 px-3 py-2 bg-white border border-[#EADBCE] rounded-xl text-xs text-stone-800 focus:outline-none focus:border-[#6B0D14]"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF4EB] hover:bg-[#F3E7D2] border border-[#D6A64B]/60 text-xs font-semibold text-[#6B0D14] cursor-pointer shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload</span>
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
              </div>
              {defaultShagunForm.qrUrl && (
                <div className="mt-2 flex items-center gap-3 p-2 rounded-xl bg-[#FAF4EB] border border-[#EADBCE]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={defaultShagunForm.qrUrl}
                    alt="Default QR Preview"
                    className="w-14 h-14 object-contain rounded bg-white p-1 border border-[#EADBCE]"
                  />
                  <button
                    type="button"
                    onClick={() => setDefaultShagunForm((prev) => ({ ...prev, qrUrl: "" }))}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Remove QR
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              {(customerDefaultShagun.qrUrl || customerDefaultShagun.upiId) ? (
                <button
                  type="button"
                  onClick={() => void handleSaveDefaultShagun(true)}
                  disabled={savingDefaultShagun}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer disabled:opacity-50"
                >
                  Clear Default
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDefaultShagunModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#EADBCE] text-xs font-semibold text-stone-600 hover:bg-[#FAF4EB] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveDefaultShagun(false)}
                  disabled={savingDefaultShagun}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] text-xs font-semibold border border-[#D6A64B]/60 cursor-pointer disabled:opacity-50"
                >
                  {savingDefaultShagun && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Default</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function WeddingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20 text-stone-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <DashboardWeddingsContent />
    </Suspense>
  );
}
