"use client";

import { useEffect, useState, use, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Users,
  Image as ImageIcon,
  Images,
  Calendar,
  Music,
  Mail,
  ChevronLeft,
  ChevronRight,
  Eye,
  Sparkles,
  Check,
  Loader2,
  Plus,
  X,
  FileText,
  Upload,
  Share2,
  Copy,
  Download,
} from "lucide-react";
import { downloadWeddingCardPdf, shareWeddingCardPdf } from "@/lib/downloadWeddingPdf";
import {
  compressImageToDataUrl,
  loadDraftFromStorage,
  saveDraftToStorage,
} from "@/lib/draftStorage";
import PublicHeader from "@/components/public/Header";
import PublicFooter from "@/components/public/Footer";
import RazorpayCheckoutModal from "@/components/payment/RazorpayCheckoutModal";

interface BasicInfoData {
  side: "groom" | "bride";
  groomName: string;
  groomShortName: string;
  brideName: string;
  brideShortName: string;
  weddingHashtag: string;
}

interface ParentsInfoData {
  brideParentsPrefix: string;
  brideParentsName: string;
  brideGrandparentsPrefix: string;
  brideGrandparentsName: string;
  groomParentsPrefix: string;
  groomParentsName: string;
  groomGrandparentsPrefix: string;
  groomGrandparentsName: string;
}

interface EventItem {
  id: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  mapLink: string;
  isSaveTheDate?: boolean;
}

interface ManifestField {
  key: string;
  label: string;
  type:
    | "text"
    | "textarea"
    | "date"
    | "time"
    | "number"
    | "email"
    | "phone"
    | "url"
    | "image"
    | "gallery"
    | "audio"
    | "boolean"
    | "select"
    | "multi-select"
    | "repeater";
  required?: boolean;
  placeholder?: string;
  defaultValue?: unknown;
  options?: string[];
  subFields?: ManifestField[];
}

interface TemplateData {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail?: string;
  format?: string;
  category?: string;
  price?: number;
  manifest?: {
    customerFields?: ManifestField[];
  };
}

const ACCORDION_ITEMS = [
  { id: "basic", label: "Basic Information", icon: Heart },
  { id: "parents", label: "Parents Details", icon: Users },
  { id: "couplePhotos", label: "Couple Photos", icon: ImageIcon },
  { id: "gallery", label: "Photo Gallery", icon: Images },
  { id: "events", label: "Events", icon: Calendar },
  { id: "music", label: "Background Music", icon: Music },
  { id: "rsvp", label: "RSVP / Message", icon: Mail },
] as const;

type AccordionId = (typeof ACCORDION_ITEMS)[number]["id"];

function CustomizeContent({ slug }: { slug: string }) {
  const router = useRouter();
  const [template, setTemplate] = useState<TemplateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [savedStatus, setSavedStatus] = useState<"saved" | "saving">("saved");

  // Basic Information open by default
  const [openSection, setOpenSection] = useState<AccordionId | null>("basic");

  const [basicInfo, setBasicInfo] = useState<BasicInfoData>({
    side: "groom",
    groomName: "",
    groomShortName: "",
    brideName: "",
    brideShortName: "",
    weddingHashtag: "",
  });

  const [parentsInfo, setParentsInfo] = useState<ParentsInfoData>({
    brideParentsPrefix: "Daughter of",
    brideParentsName: "",
    brideGrandparentsPrefix: "Grand Daughter of",
    brideGrandparentsName: "",
    groomParentsPrefix: "Son of",
    groomParentsName: "",
    groomGrandparentsPrefix: "Grand Son of",
    groomGrandparentsName: "",
  });

  const [couplePhotos, setCouplePhotos] = useState<{
    groomPhoto: string;
    bridePhoto: string;
  }>({
    groomPhoto: "",
    bridePhoto: "",
  });

  const [galleryPhotos, setGalleryPhotos] = useState<string[]>([]);
  const MAX_GALLERY_PHOTOS = 15;

  const [eventsList, setEventsList] = useState<EventItem[]>([
    {
      id: "evt-default-reception",
      name: "Reception",
      date: "",
      time: "",
      venue: "",
      mapLink: "",
      isSaveTheDate: true,
    },
  ]);

  const [backgroundMusic, setBackgroundMusic] = useState<{
    mode: "default" | "custom" | "none";
    fileName: string;
    fileUrl: string;
  }>({
    mode: "default",
    fileName: "",
    fileUrl: "",
  });
  const [defaultSiteMusic, setDefaultSiteMusic] = useState<{
    fileName: string;
    fileUrl: string;
  }>({ fileName: "", fileUrl: "" });
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [musicUploadError, setMusicUploadError] = useState("");

  const [rsvpInfo, setRsvpInfo] = useState<{
    enabled: boolean;
    message: string;
  }>({
    enabled: true,
    message: "",
  });

  const [dynamicFieldsData, setDynamicFieldsData] = useState<Record<string, unknown>>({});
  const [pdfStepIndex, setPdfStepIndex] = useState(0);

  const [draftRestored, setDraftRestored] = useState(false);

  // Load Super Admin default music for preview in the customize form
  useEffect(() => {
    fetch("/api/public/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data?.settings?.defaultMusic?.fileUrl) {
          setDefaultSiteMusic({
            fileName: data.settings.defaultMusic.fileName || "Default Theme Music",
            fileUrl: data.settings.defaultMusic.fileUrl,
          });
        }
      })
      .catch(() => {
        // ignore
      });
  }, []);

  // Restore saved draft from IndexedDB / localStorage on mount (prevents data loss without login)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const parsed = await loadDraftFromStorage(slug);
        if (parsed && !cancelled) {
          if (parsed.basicInfo) setBasicInfo((prev) => ({ ...prev, ...parsed.basicInfo }));
          if (parsed.parentsInfo) setParentsInfo((prev) => ({ ...prev, ...parsed.parentsInfo }));
          if (parsed.couplePhotos) setCouplePhotos((prev) => ({ ...prev, ...parsed.couplePhotos }));
          if (Array.isArray(parsed.galleryPhotos)) setGalleryPhotos(parsed.galleryPhotos);
          if (Array.isArray(parsed.eventsList) && parsed.eventsList.length > 0) {
            setEventsList(parsed.eventsList);
          }
          if (parsed.backgroundMusic) setBackgroundMusic((prev) => ({ ...prev, ...parsed.backgroundMusic }));
          if (parsed.rsvpInfo) setRsvpInfo((prev) => ({ ...prev, ...parsed.rsvpInfo }));
          if (parsed.dynamicFieldsData && typeof parsed.dynamicFieldsData === "object") {
            setDynamicFieldsData((prev) => ({ ...prev, ...parsed.dynamicFieldsData }));
          }
        }
        const savedStep = localStorage.getItem(`mangal_step_${slug}`);
        if (!cancelled && savedStep && ACCORDION_ITEMS.some((item) => item.id === savedStep)) {
          setOpenSection(savedStep as AccordionId);
        }
      } catch {
        // ignore corrupt draft
      } finally {
        if (!cancelled) setDraftRestored(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Persist active step immediately on step change
  useEffect(() => {
    if (!draftRestored || !openSection) return;
    try {
      localStorage.setItem(`mangal_step_${slug}`, openSection);
    } catch {
      // ignore storage errors
    }
  }, [draftRestored, slug, openSection]);

  // Auto-save draft to IndexedDB (+ lightweight localStorage mirror) on any change
  useEffect(() => {
    if (!draftRestored) return;
    const timer = setTimeout(() => {
      void saveDraftToStorage(slug, {
        basicInfo,
        parentsInfo,
        couplePhotos,
        galleryPhotos,
        eventsList,
        backgroundMusic,
        rsvpInfo,
        dynamicFieldsData,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [draftRestored, slug, basicInfo, parentsInfo, couplePhotos, galleryPhotos, eventsList, backgroundMusic, rsvpInfo, dynamicFieldsData]);

  const [showBuyModal, setShowBuyModal] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Load template metadata & saved draft
  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`/api/templates/${slug}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.template) {
            setTemplate(data.template);
          }
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    load();

    // Check if logged-in user already purchased this template
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
        : null;
    const authHeaders: Record<string, string> = {};
    if (token) authHeaders["Authorization"] = `Bearer ${token}`;

    fetch(`/api/orders/check-access?slug=${encodeURIComponent(slug)}`, {
      headers: authHeaders,
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && data.hasPurchased) {
          setHasPurchased(true);
        }
      })
      .catch(() => {});
  }, [slug]);

  const isMusicField = (field: ManifestField) =>
    field.type === "audio" || /music|audio|song/i.test(`${field.key} ${field.label}`);
  const pdfCustomerFields = (template?.manifest?.customerFields ?? []).filter(
    (field) => !isMusicField(field)
  );
  const isPdfTheme = template?.format === "pdf" && pdfCustomerFields.length > 0;
  const MAX_PDF_STEPS = 3;
  const pdfStepCount = Math.min(MAX_PDF_STEPS, Math.max(1, pdfCustomerFields.length));
  const pdfSteps: ManifestField[][] = [];
  if (pdfCustomerFields.length > 0) {
    const baseSize = Math.floor(pdfCustomerFields.length / pdfStepCount);
    const remainder = pdfCustomerFields.length % pdfStepCount;
    let offset = 0;
    for (let s = 0; s < pdfStepCount; s++) {
      const size = baseSize + (s < remainder ? 1 : 0);
      pdfSteps.push(pdfCustomerFields.slice(offset, offset + size));
      offset += size;
    }
  }
  const safePdfStepIndex = Math.min(pdfStepIndex, Math.max(0, pdfSteps.length - 1));
  const currentPdfFields = pdfSteps[safePdfStepIndex] ?? [];
  const pdfFieldStartIndex = pdfSteps
    .slice(0, safePdfStepIndex)
    .reduce((sum, step) => sum + step.length, 0);

  const updateDynamicField = (key: string, value: unknown) => {
    clearError(key);
    setSavedStatus("saving");
    setDynamicFieldsData((prev) => ({ ...prev, [key]: value }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const handleDynamicImageUpload = async (key: string, file: File | undefined) => {
    if (!file) return;
    const dataUrl = await compressImageToDataUrl(file);
    if (dataUrl) updateDynamicField(key, dataUrl);
  };

  // Auto-save draft via IndexedDB effect
  const updateBasicInfo = (patch: Partial<BasicInfoData>) => {
    Object.keys(patch).forEach((field) => clearError(field));
    setSavedStatus("saving");
    setBasicInfo((prev) => ({ ...prev, ...patch }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const updateParentsInfo = (patch: Partial<ParentsInfoData>) => {
    Object.keys(patch).forEach((field) => clearError(field));
    setSavedStatus("saving");
    setParentsInfo((prev) => ({ ...prev, ...patch }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const handleCouplePhotoUpload = async (
    role: "groomPhoto" | "bridePhoto",
    file: File | undefined
  ) => {
    if (!file) return;
    clearError(role);
    setSavedStatus("saving");
    const dataUrl = await compressImageToDataUrl(file);
    if (dataUrl) {
      setCouplePhotos((prev) => ({ ...prev, [role]: dataUrl }));
    }
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const removeCouplePhoto = (role: "groomPhoto" | "bridePhoto") => {
    setSavedStatus("saving");
    setCouplePhotos((prev) => ({ ...prev, [role]: "" }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_GALLERY_PHOTOS - galleryPhotos.length;
    if (remaining <= 0) return;
    const selected = Array.from(files).slice(0, remaining);
    setSavedStatus("saving");
    const urls = await Promise.all(selected.map((file) => compressImageToDataUrl(file)));
    const valid = urls.filter(Boolean);
    if (valid.length > 0) {
      setGalleryPhotos((prev) => [...prev, ...valid].slice(0, MAX_GALLERY_PHOTOS));
    }
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const removeGalleryPhoto = (index: number) => {
    setSavedStatus("saving");
    setGalleryPhotos((prev) => prev.filter((_, i) => i !== index));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const saveEvents = (next: EventItem[]) => {
    setSavedStatus("saving");
    setEventsList(next);
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const addEvent = () => {
    clearError("events");
    const hasSaveTheDate = eventsList.some((e) => Boolean(e.isSaveTheDate));
    saveEvents([
      ...eventsList,
      {
        id: `evt-${Date.now()}`,
        name: "",
        date: "",
        time: "",
        venue: "",
        mapLink: "",
        isSaveTheDate: !hasSaveTheDate,
      },
    ]);
  };

  const toggleSaveTheDate = (id: string) => {
    saveEvents(
      eventsList.map((e) => ({
        ...e,
        isSaveTheDate: e.id === id ? !e.isSaveTheDate : false,
      }))
    );
  };

  const updateEvent = (id: string, patch: Partial<EventItem>) => {
    Object.keys(patch).forEach((field) => clearError(`event_${id}_${field}`));
    saveEvents(eventsList.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const removeEvent = (id: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`event_${id}_name`];
      delete next[`event_${id}_date`];
      delete next[`event_${id}_time`];
      delete next[`event_${id}_venue`];
      delete next[`event_${id}_mapLink`];
      return next;
    });
    const remaining = eventsList.filter((e) => e.id !== id);
    if (remaining.length > 0 && !remaining.some((e) => e.isSaveTheDate)) {
      remaining[0] = { ...remaining[0], isSaveTheDate: true };
    }
    saveEvents(remaining);
  };

  const updateBackgroundMusic = (
    patch: Partial<{ mode: "default" | "custom" | "none"; fileName: string; fileUrl: string }>
  ) => {
    if (patch.mode !== "custom" || patch.fileUrl) {
      clearError("customMusic");
    }
    setSavedStatus("saving");
    setBackgroundMusic((prev) => ({ ...prev, ...patch }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const handleMusicUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingMusic(true);
    setMusicUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/public/upload-audio", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to upload audio file.");
      }
      updateBackgroundMusic({
        mode: "custom",
        fileName: data.fileName,
        fileUrl: data.fileUrl,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload audio file.";
      setMusicUploadError(msg);
    } finally {
      setUploadingMusic(false);
    }
  };

  const updateRsvpInfo = (patch: Partial<{ enabled: boolean; message: string }>) => {
    setSavedStatus("saving");
    setRsvpInfo((prev) => ({ ...prev, ...patch }));
    setTimeout(() => setSavedStatus("saved"), 300);
  };

  const handleOpenPreview = async () => {
    const previewWin = window.open("", "_blank");
    await saveDraftToStorage(slug, {
      basicInfo,
      parentsInfo,
      couplePhotos,
      galleryPhotos,
      eventsList,
      backgroundMusic,
      rsvpInfo,
      dynamicFieldsData,
    });
    const url = `/preview/${encodeURIComponent(slug)}?draft=1`;
    if (previewWin) {
      previewWin.opener = null;
      previewWin.location.href = url;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const validateMinLength = (value: string, label: string, min = 3): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return `${label} is required.`;
    if (trimmed.length < min) return `${label} must be at least ${min} characters.`;
    return null;
  };

  const validateStep = (stepId: AccordionId): Record<string, string> => {
    const stepErrors: Record<string, string> = {};

    if (stepId === "basic") {
      const groomErr = validateMinLength(basicInfo.groomName, "Groom's name");
      if (groomErr) stepErrors.groomName = groomErr;

      const brideErr = validateMinLength(basicInfo.brideName, "Bride's name");
      if (brideErr) stepErrors.brideName = brideErr;
    }

    if (stepId === "parents") {
      const brideParentsErr = validateMinLength(
        parentsInfo.brideParentsName,
        "Bride's parents' name"
      );
      if (brideParentsErr) stepErrors.brideParentsName = brideParentsErr;

      const groomParentsErr = validateMinLength(
        parentsInfo.groomParentsName,
        "Groom's parents' name"
      );
      if (groomParentsErr) stepErrors.groomParentsName = groomParentsErr;
    }

    if (stepId === "couplePhotos") {
      if (!couplePhotos.groomPhoto) {
        stepErrors.groomPhoto = "Groom's photo is required.";
      }
      if (!couplePhotos.bridePhoto) {
        stepErrors.bridePhoto = "Bride's photo is required.";
      }
    }

    if (stepId === "events") {
      if (eventsList.length === 0) {
        stepErrors.events = "Please add at least one event.";
      } else {
        eventsList.forEach((evt) => {
          const nameErr = validateMinLength(evt.name, "Event name");
          if (nameErr) stepErrors[`event_${evt.id}_name`] = nameErr;

          if (!evt.date.trim()) {
            stepErrors[`event_${evt.id}_date`] = "Event date is required.";
          }

          if (!evt.time.trim()) {
            stepErrors[`event_${evt.id}_time`] = "Event time is required.";
          }

          if (!evt.venue.trim()) {
            stepErrors[`event_${evt.id}_venue`] = "Venue / address is required.";
          }

          if (evt.mapLink.trim() && !/^https?:\/\/\S+/i.test(evt.mapLink.trim())) {
            stepErrors[`event_${evt.id}_mapLink`] =
              "Please enter a valid URL starting with http:// or https://.";
          }
        });
      }
    }

    if (stepId === "music") {
      if (backgroundMusic.mode === "custom" && !backgroundMusic.fileUrl) {
        stepErrors.customMusic = "Please upload a custom audio file.";
      }
    }

    return stepErrors;
  };

  const validateAllSteps = (): {
    isValid: boolean;
    firstInvalidStep: AccordionId | null;
    firstStepErrors: Record<string, string>;
  } => {
    const allErrors: Record<string, string> = {};
    let firstInvalidStep: AccordionId | null = null;
    let firstStepErrors: Record<string, string> = {};

    for (const item of ACCORDION_ITEMS) {
      const stepErrs = validateStep(item.id);
      if (Object.keys(stepErrs).length > 0) {
        if (!firstInvalidStep) {
          firstInvalidStep = item.id;
          firstStepErrors = stepErrs;
        }
        Object.assign(allErrors, stepErrs);
      }
    }

    setErrors(allErrors);
    return { isValid: !firstInvalidStep, firstInvalidStep, firstStepErrors };
  };

  const validatePdfStep = (stepIdx: number): Record<string, string> => {
    const stepFields = pdfSteps[stepIdx] ?? [];
    const stepErrors: Record<string, string> = {};
    for (const field of stepFields) {
      if (!field.required) continue;
      const val = dynamicFieldsData[field.key];
      const isEmpty =
        val === undefined ||
        val === null ||
        (typeof val === "string" && val.trim() === "") ||
        (Array.isArray(val) && val.length === 0);
      if (isEmpty) {
        stepErrors[field.key] = `${field.label} is required.`;
      }
    }
    return stepErrors;
  };

  const validatePdfFields = (): {
    isValid: boolean;
    firstInvalidStepIndex: number | null;
    firstErrors: Record<string, string>;
  } => {
    const pdfErrors: Record<string, string> = {};
    let firstInvalidStepIndex: number | null = null;
    let firstErrors: Record<string, string> = {};

    for (let i = 0; i < pdfSteps.length; i++) {
      const stepErrs = validatePdfStep(i);
      if (Object.keys(stepErrs).length > 0) {
        if (firstInvalidStepIndex === null) {
          firstInvalidStepIndex = i;
          firstErrors = stepErrs;
        }
        Object.assign(pdfErrors, stepErrs);
      }
    }

    setErrors(pdfErrors);
    return {
      isValid: firstInvalidStepIndex === null,
      firstInvalidStepIndex,
      firstErrors,
    };
  };

  const goToPdfStep = (targetIdx: number) => {
    if (targetIdx > safePdfStepIndex) {
      for (let i = safePdfStepIndex; i < targetIdx; i++) {
        const stepErrors = validatePdfStep(i);
        if (Object.keys(stepErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...stepErrors }));
          setPdfStepIndex(i);
          focusFirstError(stepErrors);
          return;
        }
      }
    }
    setPdfStepIndex(targetIdx);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleNextPdfStep = () => {
    const stepErrors = validatePdfStep(safePdfStepIndex);
    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      focusFirstError(stepErrors);
      return;
    }
    if (safePdfStepIndex < pdfSteps.length - 1) {
      setPdfStepIndex(safePdfStepIndex + 1);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const handlePrevPdfStep = () => {
    if (safePdfStepIndex > 0) {
      setPdfStepIndex(safePdfStepIndex - 1);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const focusFirstError = (stepErrors: Record<string, string>) => {
    const firstKey = Object.keys(stepErrors)[0];
    if (!firstKey || typeof document === "undefined") return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus({ preventScroll: true });
        }
      });
    });
  };

  const handlePublishCard = async () => {
    if (isPdfTheme) {
      const { isValid, firstInvalidStepIndex, firstErrors } = validatePdfFields();
      if (!isValid) {
        if (firstInvalidStepIndex !== null) setPdfStepIndex(firstInvalidStepIndex);
        focusFirstError(firstErrors);
        return;
      }
    } else {
      const { isValid, firstInvalidStep, firstStepErrors } = validateAllSteps();
      if (!isValid && firstInvalidStep) {
        setOpenSection(firstInvalidStep);
        focusFirstError(firstStepErrors);
        return;
      }
    }

    setPublishError(null);
    setPublishing(true);
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
          : null;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const saveTheDateEvent =
        eventsList.find((e) => e.isSaveTheDate && e.date) ||
        eventsList.find((e) => e.date);

      const customerDataPayload = isPdfTheme
        ? {
            ...dynamicFieldsData,
            backgroundMusic: { mode: "none", fileName: "", fileUrl: "" },
            groomName:
              (dynamicFieldsData.groomName as string) ||
              (dynamicFieldsData.groomFullName as string) ||
              (dynamicFieldsData.groomShortName as string) ||
              (dynamicFieldsData.groom_name as string) ||
              "",
            brideName:
              (dynamicFieldsData.brideName as string) ||
              (dynamicFieldsData.brideFullName as string) ||
              (dynamicFieldsData.brideShortName as string) ||
              (dynamicFieldsData.bride_name as string) ||
              "",
          }
        : {
            ...basicInfo,
            ...parentsInfo,
            couplePhotos,
            galleryPhotos,
            events: eventsList,
            ...(saveTheDateEvent?.date ? { weddingDate: saveTheDateEvent.date } : {}),
            ...(saveTheDateEvent?.venue
              ? { weddingVenue: saveTheDateEvent.venue, venue: saveTheDateEvent.venue }
              : {}),
            backgroundMusic:
              template?.format === "pdf"
                ? { mode: "none", fileName: "", fileUrl: "" }
                : backgroundMusic,
            rsvp: rsvpInfo,
            groom_name: basicInfo.groomName,
            bride_name: basicInfo.brideName,
            groomParents: parentsInfo.groomParentsName,
            brideParents: parentsInfo.brideParentsName,
            hashtag: basicInfo.weddingHashtag,
          };

      const res = await fetch("/api/orders/publish-card", {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({
          templateSlug: slug,
          customerData: customerDataPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setPublishError(data.error || "Publish karne me dikkat aayi.");
        return;
      }

      setPublishedUrl(data.liveUrl);
    } catch {
      setPublishError("Network error while publishing card.");
    } finally {
      setPublishing(false);
    }
  };

  const getFullPublishedUrl = () => {
    if (!publishedUrl) return "";
    if (/^https?:\/\//i.test(publishedUrl)) return publishedUrl;
    if (typeof window !== "undefined") {
      return `${window.location.origin}${publishedUrl.startsWith("/") ? "" : "/"}${publishedUrl}`;
    }
    return publishedUrl;
  };

  const handleCopyShareLink = async () => {
    const fullUrl = getFullPublishedUrl();
    if (!fullUrl) return;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    const fullUrl = getFullPublishedUrl();
    if (!fullUrl) return;
    const shareTitle = template?.name ? `${template.name} — Wedding Invitation` : "Wedding Invitation";
    const shareText = "You are cordially invited to our wedding! View the invitation here:";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: fullUrl });
        return;
      } catch {
        // user cancelled or unsupported -> fallback to copy
      }
    }
    await handleCopyShareLink();
  };

  const handleWhatsAppShare = () => {
    const fullUrl = getFullPublishedUrl();
    if (!fullUrl) return;
    const text = encodeURIComponent(
      `🙏 You are cordially invited to our wedding! View the invitation card here:\n${fullUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const handleDownloadPublishedPdf = async () => {
    if (!publishedUrl) return;
    const match = publishedUrl.match(/\/w\/([^/?#]+)/);
    const weddingSlug = match ? decodeURIComponent(match[1]) : slug;
    setDownloadingPdf(true);
    try {
      await downloadWeddingCardPdf(
        `/api/public/wedding/${encodeURIComponent(weddingSlug)}/render`,
        `${weddingSlug}-invitation.pdf`
      );
    } catch {
      setPublishError("PDF download karne me dikkat aayi. Dobara try karein.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSharePublishedPdf = async () => {
    if (!publishedUrl) return;
    const match = publishedUrl.match(/\/w\/([^/?#]+)/);
    const weddingSlug = match ? decodeURIComponent(match[1]) : slug;
    setSharingPdf(true);
    try {
      await shareWeddingCardPdf(
        `/api/public/wedding/${encodeURIComponent(weddingSlug)}/render`,
        `${weddingSlug}-invitation.pdf`,
        template?.name || "Wedding Invitation"
      );
    } catch {
      setPublishError("PDF share karne me dikkat aayi. Dobara try karein.");
    } finally {
      setSharingPdf(false);
    }
  };

  const activeStep: AccordionId = openSection || "basic";
  const activeStepIndex = ACCORDION_ITEMS.findIndex((item) => item.id === activeStep);
  const currentStepItem = ACCORDION_ITEMS[activeStepIndex] || ACCORDION_ITEMS[0];
  const CurrentStepIcon = currentStepItem.icon;

  const goToStep = (id: AccordionId) => {
    const targetIndex = ACCORDION_ITEMS.findIndex((item) => item.id === id);
    if (targetIndex > activeStepIndex) {
      for (let i = activeStepIndex; i < targetIndex; i++) {
        const stepId = ACCORDION_ITEMS[i].id;
        const stepErrors = validateStep(stepId);
        if (Object.keys(stepErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...stepErrors }));
          setOpenSection(stepId);
          focusFirstError(stepErrors);
          return;
        }
      }
    }

    setOpenSection(id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handlePrevStep = () => {
    if (activeStepIndex > 0) {
      goToStep(ACCORDION_ITEMS[activeStepIndex - 1].id);
    }
  };

  const handleNextStep = () => {
    const stepErrors = validateStep(activeStep);
    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      focusFirstError(stepErrors);
      return;
    }
    if (activeStepIndex < ACCORDION_ITEMS.length - 1) {
      setOpenSection(ACCORDION_ITEMS[activeStepIndex + 1].id);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const inputClass = (hasError: boolean, extra = "px-4 py-3") =>
    `w-full ${extra} rounded-xl border bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 transition ${
      hasError
        ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
        : "border-[#EADBCE] focus:ring-[#720E16]/20 focus:border-[#720E16]"
    }`;

  const renderError = (key: string) =>
    errors[key] ? (
      <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
        {errors[key]}
      </p>
    ) : null;

  const groomFields = (
    <div className="space-y-4">
      <div className="text-xs font-bold tracking-widest uppercase text-[#720E16] border-b border-[#EADBCE] pb-2">
        Groom&apos;s Details
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-800 mb-1.5">
          Groom&apos;s Name <span className="text-[#720E16]">*</span>
        </label>
        <input
          type="text"
          data-field="groomName"
          value={basicInfo.groomName}
          onChange={(e) => updateBasicInfo({ groomName: e.target.value })}
          placeholder="e.g. Aarav Sharma"
          aria-invalid={Boolean(errors.groomName)}
          className={inputClass(Boolean(errors.groomName))}
        />
        {renderError("groomName")}
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-800 mb-1.5">
          Groom&apos;s Short Name <span className="text-stone-400 font-normal">(Optional)</span>
        </label>
        <input
          type="text"
          value={basicInfo.groomShortName}
          onChange={(e) => updateBasicInfo({ groomShortName: e.target.value })}
          placeholder="e.g. Vijay"
          className="w-full px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition"
        />
      </div>
    </div>
  );

  const brideFields = (
    <div className="space-y-4">
      <div className="text-xs font-bold tracking-widest uppercase text-[#720E16] border-b border-[#EADBCE] pb-2">
        Bride&apos;s Details
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-800 mb-1.5">
          Bride&apos;s Name <span className="text-[#720E16]">*</span>
        </label>
        <input
          type="text"
          data-field="brideName"
          value={basicInfo.brideName}
          onChange={(e) => updateBasicInfo({ brideName: e.target.value })}
          placeholder="e.g. Ananya Verma"
          aria-invalid={Boolean(errors.brideName)}
          className={inputClass(Boolean(errors.brideName))}
        />
        {renderError("brideName")}
      </div>
      <div>
        <label className="block text-sm font-semibold text-stone-800 mb-1.5">
          Bride&apos;s Short Name <span className="text-stone-400 font-normal">(Optional)</span>
        </label>
        <input
          type="text"
          value={basicInfo.brideShortName}
          onChange={(e) => updateBasicInfo({ brideShortName: e.target.value })}
          placeholder="e.g. Rashima"
          className="w-full px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FAF4EB]/70 via-[#FDFBF7] to-white text-stone-900 font-sans flex flex-col">
      <PublicHeader />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {loading ? (
          <div className="py-24 text-center bg-white rounded-3xl border border-[#EADBCE] shadow-sm">
            <Loader2 className="w-7 h-7 animate-spin text-[#720E16] mx-auto mb-3" />
            <p className="text-sm text-stone-500">Loading customization studio...</p>
          </div>
        ) : (
          <>
            {/* Royal Studio Top Header */}
            <div className="bg-gradient-to-r from-[#50080E] via-[#720E16] to-[#50080E] rounded-3xl p-5 sm:p-6 text-[#FDFBF7] shadow-lg border border-[#D6A64B]/40 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#EDD08D] font-semibold">
                    <span>✦ Customization Studio</span>
                    <span>•</span>
                    <span>
                      Step {isPdfTheme ? safePdfStepIndex + 1 : activeStepIndex + 1} of{" "}
                      {isPdfTheme ? pdfSteps.length : ACCORDION_ITEMS.length}
                    </span>
                  </div>
                  <div className="text-lg sm:text-xl font-semibold text-[#FDF2D0] leading-snug tracking-normal">
                    {template?.name || "Customize Your Invitation"}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/25 border border-[#D6A64B]/30 text-[11px] text-[#FDF2D0]/90 whitespace-nowrap shrink-0">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {savedStatus === "saving" ? "Saving..." : "Saved"}
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:brightness-105 text-[#42050D] text-xs font-bold shadow-md transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Live Preview</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4 h-1.5 w-full bg-black/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D6A64B] rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      isPdfTheme
                        ? ((safePdfStepIndex + 1) / Math.max(1, pdfSteps.length)) * 100
                        : ((activeStepIndex + 1) / ACCORDION_ITEMS.length) * 100
                    }%`,
                  }}
                />
              </div>
            </div>

            {isPdfTheme ? (
              <>
                {pdfSteps.length > 1 && (
                  <div className="mb-6 overflow-x-auto pb-1 no-scrollbar">
                    <div className="flex items-center gap-2 min-w-max">
                      {pdfSteps.map((stepFields, idx) => {
                        const isActive = idx === safePdfStepIndex;
                        const isCompleted = idx < safePdfStepIndex;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => goToPdfStep(idx)}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold transition border cursor-pointer ${
                              isActive
                                ? "bg-[#720E16] text-white border-[#720E16] shadow-sm"
                                : isCompleted
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70"
                                : "bg-white text-stone-600 border-[#EADBCE] hover:border-[#720E16]/40 hover:text-[#720E16]"
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                isActive
                                  ? "bg-white/20 text-white"
                                  : isCompleted
                                  ? "bg-emerald-600 text-white"
                                  : "bg-[#FAF4EB] text-stone-700"
                              }`}
                            >
                              {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                            </span>
                            <span>Step {idx + 1}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-3xl border border-[#EADBCE] shadow-md overflow-hidden">
                  <div className="px-5 sm:px-7 py-4 bg-[#FAF4EB]/70 border-b border-[#EADBCE] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#720E16]/10 text-[#720E16] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="font-serif text-lg sm:text-xl font-bold text-[#720E16]">
                          Step {safePdfStepIndex + 1} of {pdfSteps.length} — Invitation Details
                        </h2>
                        <p className="text-xs text-stone-500">
                          Fill in the details for this section below.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 sm:p-7">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {currentPdfFields.map((field) => {
                      const datePartOptions = /wedding\s*month|weddingMonth/i.test(
                        `${field.key} ${field.label}`
                      )
                        ? [
                            "January",
                            "February",
                            "March",
                            "April",
                            "May",
                            "June",
                            "July",
                            "August",
                            "September",
                            "October",
                            "November",
                            "December",
                          ]
                        : /wedding\s*day\s*\(date\)|wedding\s*date\s*\(day\s*number\)|weddingDayNumber|weddingDateNumber/i.test(
                            `${field.key} ${field.label}`
                          )
                        ? Array.from({ length: 31 }, (_, i) => String(i + 1))
                        : /wedding\s*day\s*of\s*week|weddingDayOfWeek/i.test(
                            `${field.key} ${field.label}`
                          )
                        ? [
                            "Sunday",
                            "Monday",
                            "Tuesday",
                            "Wednesday",
                            "Thursday",
                            "Friday",
                            "Saturday",
                          ]
                        : /wedding\s*year|weddingYear/i.test(`${field.key} ${field.label}`)
                        ? ["2025", "2026", "2027", "2028", "2029", "2030", "2031", "2032"]
                        : null;
                      const val = dynamicFieldsData[field.key];
                      const hasErr = Boolean(errors[field.key]);
                      const isWide =
                        field.type === "textarea" ||
                        field.type === "image" ||
                        field.type === "gallery" ||
                        field.type === "repeater" ||
                        field.type === "multi-select";

                      return (
                        <div key={field.key} className={isWide ? "md:col-span-2" : ""}>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 mb-2">
                            {field.label}
                            {field.required && <span className="text-rose-500 ml-1">*</span>}
                          </label>

                          {field.type === "textarea" ? (
                            <textarea
                              data-field={field.key}
                              rows={3}
                              value={typeof val === "string" ? val : ""}
                              onChange={(e) => updateDynamicField(field.key, e.target.value)}
                              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                              className={inputClass(hasErr)}
                            />
                          ) : field.type === "select" || datePartOptions ? (
                            <select
                              data-field={field.key}
                              value={typeof val === "string" ? val : ""}
                              onChange={(e) => updateDynamicField(field.key, e.target.value)}
                              className={inputClass(hasErr)}
                            >
                              <option value="">Select {field.label}</option>
                              {(datePartOptions || field.options || []).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === "multi-select" ? (
                            <div data-field={field.key} className="flex flex-wrap gap-2">
                              {(field.options || []).map((opt) => {
                                const selected = Array.isArray(val) ? (val as string[]) : [];
                                const isSelected = selected.includes(opt);
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => {
                                      const next = isSelected
                                        ? selected.filter((item) => item !== opt)
                                        : [...selected, opt];
                                      updateDynamicField(field.key, next);
                                    }}
                                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                                      isSelected
                                        ? "bg-[#720E16] text-white border-[#720E16]"
                                        : "bg-white text-stone-700 border-[#EADBCE] hover:border-[#720E16]/40"
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : field.type === "boolean" ? (
                            <button
                              type="button"
                              data-field={field.key}
                              onClick={() => updateDynamicField(field.key, !Boolean(val))}
                              className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer ${
                                Boolean(val)
                                  ? "bg-[#720E16]/10 border-[#720E16] text-[#720E16]"
                                  : "bg-white border-[#EADBCE] text-stone-600"
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border ${
                                  Boolean(val)
                                    ? "bg-[#720E16] border-[#720E16] text-white"
                                    : "border-stone-300 bg-white"
                                }`}
                              >
                                {Boolean(val) && <Check className="w-3 h-3" />}
                              </span>
                              <span>{Boolean(val) ? "Enabled" : "Disabled"}</span>
                            </button>
                          ) : field.type === "image" ? (
                            <div
                              data-field={field.key}
                              className={`rounded-2xl border border-dashed p-4 flex flex-wrap items-center gap-4 ${
                                hasErr ? "border-rose-500 bg-rose-50/30" : "border-[#EADBCE] bg-[#FAF4EB]/40"
                              }`}
                            >
                              {typeof val === "string" && val ? (
                                <img
                                  src={val}
                                  alt={field.label}
                                  className="w-20 h-20 rounded-xl object-cover border border-[#EADBCE]"
                                />
                              ) : (
                                <div className="w-20 h-20 rounded-xl bg-white border border-[#EADBCE] flex items-center justify-center text-stone-400">
                                  <ImageIcon className="w-6 h-6" />
                                </div>
                              )}
                              <div className="flex flex-wrap items-center gap-2">
                                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#720E16] hover:bg-[#5A0910] text-white text-xs font-semibold cursor-pointer transition">
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{val ? "Change Image" : "Upload Image"}</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) =>
                                      handleDynamicImageUpload(field.key, e.target.files?.[0])
                                    }
                                  />
                                </label>
                                {typeof val === "string" && val && (
                                  <button
                                    type="button"
                                    onClick={() => updateDynamicField(field.key, "")}
                                    className="px-3 py-2 rounded-full border border-[#EADBCE] bg-white hover:bg-rose-50 text-xs font-medium text-stone-600 hover:text-rose-600 cursor-pointer transition"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : field.type === "repeater" ? (
                            <div data-field={field.key} className="space-y-3">
                              {(Array.isArray(val) ? (val as Record<string, unknown>[]) : []).map(
                                (item, idx) => {
                                  const items = val as Record<string, unknown>[];
                                  return (
                                    <div
                                      key={idx}
                                      className="p-4 rounded-2xl border border-[#EADBCE] bg-[#FAF4EB]/40 space-y-3"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-[#720E16]">
                                          {field.label} #{idx + 1}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateDynamicField(
                                              field.key,
                                              items.filter((_, i) => i !== idx)
                                            )
                                          }
                                          className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                          Remove
                                        </button>
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {(field.subFields || []).map((sub) => (
                                          <div key={sub.key}>
                                            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                                              {sub.label}
                                            </label>
                                            <input
                                              type={
                                                sub.type === "date" ||
                                                sub.type === "time" ||
                                                sub.type === "number" ||
                                                sub.type === "email" ||
                                                sub.type === "url"
                                                  ? sub.type
                                                  : sub.type === "phone"
                                                  ? "tel"
                                                  : "text"
                                              }
                                              value={
                                                typeof item[sub.key] === "string" ||
                                                typeof item[sub.key] === "number"
                                                  ? String(item[sub.key])
                                                  : ""
                                              }
                                              onChange={(e) => {
                                                const nextItems = items.map((row, rIdx) =>
                                                  rIdx === idx
                                                    ? { ...row, [sub.key]: e.target.value }
                                                    : row
                                                );
                                                updateDynamicField(field.key, nextItems);
                                              }}
                                              placeholder={sub.placeholder || sub.label}
                                              className={inputClass(false, "px-3 py-2")}
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                }
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const existing = Array.isArray(val)
                                    ? (val as Record<string, unknown>[])
                                    : [];
                                  const emptyRow: Record<string, string> = {};
                                  for (const sub of field.subFields || []) {
                                    emptyRow[sub.key] = "";
                                  }
                                  updateDynamicField(field.key, [...existing, emptyRow]);
                                }}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#720E16]/30 bg-[#FAF4EB] hover:bg-[#720E16] hover:text-white text-[#720E16] text-xs font-semibold transition cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add {field.label}</span>
                              </button>
                            </div>
                          ) : (
                            <input
                              data-field={field.key}
                              type={
                                field.type === "date" ||
                                field.type === "time" ||
                                field.type === "number" ||
                                field.type === "email" ||
                                field.type === "url"
                                  ? field.type
                                  : field.type === "phone"
                                  ? "tel"
                                  : "text"
                              }
                              value={
                                typeof val === "string" || typeof val === "number"
                                  ? String(val)
                                  : ""
                              }
                              onChange={(e) => updateDynamicField(field.key, e.target.value)}
                              placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                              className={inputClass(hasErr)}
                            />
                          )}

                          {renderError(field.key)}
                        </div>
                      );
                    })}
                  </div>

                  {/* PDF Form Footer */}
                  <div className="mt-8 pt-5 border-t border-[#EADBCE]/70 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {safePdfStepIndex > 0 && (
                        <button
                          type="button"
                          onClick={handlePrevPdfStep}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs sm:text-sm font-semibold text-stone-700 transition cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span>Back</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenPreview}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs sm:text-sm font-semibold text-stone-800 transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4 text-[#720E16]" />
                        <span>Preview</span>
                      </button>

                      {safePdfStepIndex < pdfSteps.length - 1 ? (
                        <button
                          type="button"
                          onClick={handleNextPdfStep}
                          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition cursor-pointer"
                        >
                          <span>Next Step</span>
                          <ChevronRight className="w-4 h-4 text-[#EDD08D]" />
                        </button>
                      ) : hasPurchased ? (
                        <button
                          type="button"
                          onClick={handlePublishCard}
                          disabled={publishing}
                          className="px-6 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {publishing ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Publishing...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Save &amp; Publish Live Card</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const { isValid, firstInvalidStepIndex, firstErrors } =
                              validatePdfFields();
                            if (!isValid) {
                              if (firstInvalidStepIndex !== null) {
                                setPdfStepIndex(firstInvalidStepIndex);
                              }
                              focusFirstError(firstErrors);
                              return;
                            }
                            setShowBuyModal(true);
                          }}
                          className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:brightness-105 text-[#42050D] text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                        >
                          Buy &amp; Publish (₹{template?.price || 399})
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              </>
            ) : (
              <>
                {/* Multi-Step Stepper */}
            <div className="mb-6 overflow-x-auto pb-1 no-scrollbar">
              <div className="flex items-center gap-2 min-w-max">
                {ACCORDION_ITEMS.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeStep;
                  const isCompleted = idx < activeStepIndex;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goToStep(item.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#720E16] text-white border-[#720E16] shadow-md"
                          : isCompleted
                            ? "bg-[#FAF4EB] text-[#720E16] border-[#D6A64B]/60 hover:bg-[#FCECEE]"
                            : "bg-white text-stone-600 border-[#EADBCE] hover:border-[#720E16]/40 hover:text-stone-900"
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                          isActive
                            ? "bg-[#D6A64B] text-[#42050D]"
                            : isCompleted
                              ? "bg-[#720E16]/15 text-[#720E16]"
                              : "bg-stone-100 text-stone-500"
                        }`}
                      >
                        {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Step Card */}
            <div className="bg-white rounded-3xl border border-[#EADBCE] shadow-md overflow-hidden">
              {/* Step Card Header */}
              <div className="px-5 sm:px-7 py-4 bg-[#FAF4EB]/70 border-b border-[#EADBCE] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[#720E16] text-[#EDD08D] flex items-center justify-center shadow-xs shrink-0">
                    <CurrentStepIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#720E16]">
                      Step {activeStepIndex + 1} of {ACCORDION_ITEMS.length}
                    </p>
                    <div className="font-semibold text-base sm:text-lg text-stone-900 leading-tight">
                      {currentStepItem.label}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step Body */}
              <div>
                {activeStep === "basic" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-6">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Tell us about the couple.
                        </p>

                        {/* Bride Side or Groom Side */}
                        <div className="space-y-2">
                          <div className="text-sm font-bold text-stone-900">
                            Bride Side or Groom Side
                          </div>
                          <p className="text-xs text-stone-500">
                            Whose family is sending the invitation? That person&apos;s name will appear first.
                          </p>

                          {/* Segmented Toggle */}
                          <div className="grid grid-cols-2 p-1 rounded-xl border border-[#EADBCE] bg-[#FAF4EB]/50 mt-2">
                            <button
                              type="button"
                              onClick={() => updateBasicInfo({ side: "groom" })}
                              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition cursor-pointer ${
                                basicInfo.side === "groom"
                                  ? "bg-white text-[#720E16] shadow-xs border border-[#EADBCE]"
                                  : "text-stone-600 hover:text-stone-900"
                              }`}
                            >
                              <span>🤵</span>
                              <span>Groom&apos;s Side</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => updateBasicInfo({ side: "bride" })}
                              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition cursor-pointer ${
                                basicInfo.side === "bride"
                                  ? "bg-white text-[#720E16] shadow-xs border border-[#EADBCE]"
                                  : "text-stone-600 hover:text-stone-900"
                              }`}
                            >
                              <span>👰</span>
                              <span>Bride&apos;s Side</span>
                            </button>
                          </div>
                        </div>

                        {/* Dynamic Order: Groom first or Bride first */}
                        {basicInfo.side === "groom" ? (
                          <>
                            {groomFields}
                            {brideFields}
                          </>
                        ) : (
                          <>
                            {brideFields}
                            {groomFields}
                          </>
                        )}

                        {/* Wedding Hashtag */}
                        <div>
                          <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                            Wedding Hashtag{" "}
                            <span className="text-stone-400 font-normal">(Optional)</span>
                          </label>
                          <input
                            type="text"
                            value={basicInfo.weddingHashtag}
                            onChange={(e) =>
                              updateBasicInfo({ weddingHashtag: e.target.value })
                            }
                            placeholder="e.g. #ForeverTogether"
                            className="w-full px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition"
                          />
                          <p className="text-xs text-stone-400 mt-1.5">
                            Shown on your website exactly as you type it.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Parents Details Accordion Body */}
                {activeStep === "parents" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-6">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Add the parents&apos; and grandparents&apos; names shown on your invitation.
                        </p>

                        {/* BRIDE'S FAMILY */}
                        <div className="space-y-4">
                          <div className="text-xs font-bold tracking-widest uppercase text-[#720E16] border-b border-[#EADBCE] pb-2">
                            Bride&apos;s Family
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                              Bride&apos;s Mother&apos;s and Father&apos;s Name <span className="text-[#720E16]">*</span>
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <select
                                value={parentsInfo.brideParentsPrefix}
                                onChange={(e) =>
                                  updateParentsInfo({ brideParentsPrefix: e.target.value })
                                }
                                aria-label="Bride parents relation"
                                className="sm:w-44 shrink-0 px-3.5 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] cursor-pointer"
                              >
                                <option value="Daughter of">Daughter of</option>
                                <option value="D/o">D/o</option>
                                <option value="Smt. & Shri">Smt. &amp; Shri</option>
                              </select>
                              <input
                                type="text"
                                data-field="brideParentsName"
                                value={parentsInfo.brideParentsName}
                                onChange={(e) =>
                                  updateParentsInfo({ brideParentsName: e.target.value })
                                }
                                placeholder="e.g. Mrs. & Mr. Sharma"
                                aria-invalid={Boolean(errors.brideParentsName)}
                                className={`flex-1 ${inputClass(Boolean(errors.brideParentsName))}`}
                              />
                            </div>
                            {renderError("brideParentsName")}
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                              Bride&apos;s Grandmother&apos;s and Grandfather&apos;s Name{" "}
                              <span className="text-stone-400 font-normal">(Optional)</span>
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <select
                                value={parentsInfo.brideGrandparentsPrefix}
                                onChange={(e) =>
                                  updateParentsInfo({ brideGrandparentsPrefix: e.target.value })
                                }
                                aria-label="Bride grandparents relation"
                                className="sm:w-44 shrink-0 px-3.5 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] cursor-pointer"
                              >
                                <option value="Grand Daughter of">Grand Daughter of</option>
                                <option value="Granddaughter of">Granddaughter of</option>
                              </select>
                              <input
                                type="text"
                                value={parentsInfo.brideGrandparentsName}
                                onChange={(e) =>
                                  updateParentsInfo({ brideGrandparentsName: e.target.value })
                                }
                                placeholder="Grandmother's and Grandfather's Names"
                                className="flex-1 px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition"
                              />
                            </div>
                          </div>
                        </div>

                        {/* GROOM'S FAMILY */}
                        <div className="space-y-4">
                          <div className="text-xs font-bold tracking-widest uppercase text-[#720E16] border-b border-[#EADBCE] pb-2">
                            Groom&apos;s Family
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                              Groom&apos;s Mother&apos;s and Father&apos;s Name <span className="text-[#720E16]">*</span>
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <select
                                value={parentsInfo.groomParentsPrefix}
                                onChange={(e) =>
                                  updateParentsInfo({ groomParentsPrefix: e.target.value })
                                }
                                aria-label="Groom parents relation"
                                className="sm:w-44 shrink-0 px-3.5 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] cursor-pointer"
                              >
                                <option value="Son of">Son of</option>
                                <option value="S/o">S/o</option>
                                <option value="Smt. & Shri">Smt. &amp; Shri</option>
                              </select>
                              <input
                                type="text"
                                data-field="groomParentsName"
                                value={parentsInfo.groomParentsName}
                                onChange={(e) =>
                                  updateParentsInfo({ groomParentsName: e.target.value })
                                }
                                placeholder="e.g. Mrs. & Mr. Verma"
                                aria-invalid={Boolean(errors.groomParentsName)}
                                className={`flex-1 ${inputClass(Boolean(errors.groomParentsName))}`}
                              />
                            </div>
                            {renderError("groomParentsName")}
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                              Groom&apos;s Grandmother&apos;s and Grandfather&apos;s Name{" "}
                              <span className="text-stone-400 font-normal">(Optional)</span>
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2.5">
                              <select
                                value={parentsInfo.groomGrandparentsPrefix}
                                onChange={(e) =>
                                  updateParentsInfo({ groomGrandparentsPrefix: e.target.value })
                                }
                                aria-label="Groom grandparents relation"
                                className="sm:w-44 shrink-0 px-3.5 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] cursor-pointer"
                              >
                                <option value="Grand Son of">Grand Son of</option>
                                <option value="Grandson of">Grandson of</option>
                              </select>
                              <input
                                type="text"
                                value={parentsInfo.groomGrandparentsName}
                                onChange={(e) =>
                                  updateParentsInfo({ groomGrandparentsName: e.target.value })
                                }
                                placeholder="Grandmother's and Grandfather's Names"
                                className="flex-1 px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Couple Photos Accordion Body */}
                {activeStep === "couplePhotos" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-6">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Add individual photos of the groom and bride.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-2">
                          {(
                            [
                              { key: "groomPhoto", label: "Groom's Photo" },
                              { key: "bridePhoto", label: "Bride's Photo" },
                            ] as const
                          ).map((slot) => {
                            const photoUrl = couplePhotos[slot.key];
                            return (
                              <div
                                key={slot.key}
                                className="flex flex-col items-center text-center space-y-3"
                              >
                                <div className="text-sm font-bold text-stone-800">
                                  {slot.label} <span className="text-[#720E16]">*</span>
                                </div>

                                <div
                                  data-field={slot.key}
                                  tabIndex={-1}
                                  className={`w-36 h-36 rounded-2xl border border-dashed bg-stone-50/70 flex items-center justify-center overflow-hidden relative outline-none ${
                                    errors[slot.key] ? "border-rose-500" : "border-stone-200"
                                  }`}
                                >
                                  {photoUrl ? (
                                    <>
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={photoUrl}
                                        alt={slot.label}
                                        className="w-full h-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => removeCouplePhoto(slot.key)}
                                        aria-label={`Remove ${slot.label}`}
                                        title="Remove photo"
                                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-[#720E16] text-white flex items-center justify-center transition cursor-pointer shadow-xs"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <ImageIcon className="w-8 h-8 text-stone-400" />
                                  )}
                                </div>

                                <label className="inline-flex items-center justify-center px-6 py-2 rounded-full border border-[#720E16]/40 text-[#720E16] hover:bg-[#FAF4EB] text-sm font-semibold transition cursor-pointer">
                                  <span>{photoUrl ? "Change" : "Upload"}</span>
                                  <input
                                    type="file"
                                    accept="image/*,.heic"
                                    className="hidden"
                                    onChange={(e) => {
                                      handleCouplePhotoUpload(
                                        slot.key,
                                        e.target.files?.[0]
                                      );
                                      e.target.value = "";
                                    }}
                                  />
                                </label>

                                {renderError(slot.key)}

                                <p className="text-xs text-stone-400">
                                  JPG, PNG, GIF, WebP, HEIC
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Photo Gallery Accordion Body */}
                {activeStep === "gallery" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-4">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Photo Gallery &mdash; {galleryPhotos.length} / {MAX_GALLERY_PHOTOS} photo(s)
                        </p>

                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                          {galleryPhotos.map((src, idx) => (
                            <div
                              key={idx}
                              className="relative aspect-square rounded-2xl overflow-hidden border border-[#EADBCE] bg-stone-50 group"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={src}
                                alt={`Gallery ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => removeGalleryPhoto(idx)}
                                aria-label={`Remove gallery photo ${idx + 1}`}
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-[#720E16] text-white flex items-center justify-center transition cursor-pointer shadow-xs"
                                title="Remove photo"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}

                          {galleryPhotos.length < MAX_GALLERY_PHOTOS && (
                            <label className="aspect-square rounded-2xl border border-dashed border-stone-300 hover:border-[#720E16] bg-stone-50/70 hover:bg-[#FAF4EB]/60 flex flex-col items-center justify-center gap-1 text-stone-500 hover:text-[#720E16] transition cursor-pointer">
                              <Plus className="w-5 h-5" />
                              <span className="text-xs font-medium">Add Photo</span>
                              <input
                                type="file"
                                multiple
                                accept="image/*,.heic"
                                className="hidden"
                                onChange={(e) => {
                                  handleGalleryUpload(e.target.files);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          )}
                        </div>

                        <p className="text-xs text-stone-400">
                          Supported formats: JPG, PNG, GIF, WebP, HEIC. Max {MAX_GALLERY_PHOTOS} photos.
                        </p>
                      </div>
                    )}

                    {/* Events Accordion Body */}
                {activeStep === "events" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-4">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Add one or more events to your invitation website.
                        </p>

                        {eventsList.length === 0 ? (
                          <div>
                            <div
                              data-field="events"
                              tabIndex={-1}
                              className={`rounded-2xl border border-dashed py-10 text-center text-sm outline-none ${
                                errors.events
                                  ? "border-rose-400 bg-rose-50/40 text-rose-700"
                                  : "border-[#EADBCE] bg-stone-50/40 text-stone-500"
                              }`}
                            >
                              No events added yet
                            </div>
                            {renderError("events")}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {eventsList.map((evt, idx) => (
                              <div
                                key={evt.id}
                                className="p-4 rounded-2xl border border-[#EADBCE] bg-[#FAF4EB]/30 space-y-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-bold uppercase tracking-wider text-[#720E16]">
                                    Event {idx + 1}
                                  </span>
                                  <div className="flex items-center gap-3">
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={Boolean(evt.isSaveTheDate)}
                                      onClick={() => toggleSaveTheDate(evt.id)}
                                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors cursor-pointer ${
                                        evt.isSaveTheDate
                                          ? "border-[#720E16] bg-[#720E16]/10 text-[#720E16]"
                                          : "border-stone-200 bg-white text-stone-500 hover:border-stone-300"
                                      }`}
                                    >
                                      <span>Save the Date</span>
                                      <span
                                        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                                          evt.isSaveTheDate ? "bg-[#720E16]" : "bg-stone-300"
                                        }`}
                                      >
                                        <span
                                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                            evt.isSaveTheDate ? "translate-x-3.5" : "translate-x-0.5"
                                          }`}
                                        />
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeEvent(evt.id)}
                                      className="text-xs text-stone-400 hover:text-[#720E16] flex items-center gap-1 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Remove
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                                      Event Name <span className="text-[#720E16]">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      data-field={`event_${evt.id}_name`}
                                      value={evt.name}
                                      onChange={(e) =>
                                        updateEvent(evt.id, { name: e.target.value })
                                      }
                                      placeholder="Event Name (e.g. Haldi, Sangeet)"
                                      aria-invalid={Boolean(errors[`event_${evt.id}_name`])}
                                      className={inputClass(
                                        Boolean(errors[`event_${evt.id}_name`]),
                                        "px-3.5 py-2.5"
                                      )}
                                    />
                                    {renderError(`event_${evt.id}_name`)}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                                      Event Date <span className="text-[#720E16]">*</span>
                                    </label>
                                    <input
                                      type="date"
                                      data-field={`event_${evt.id}_date`}
                                      value={evt.date}
                                      onChange={(e) =>
                                        updateEvent(evt.id, { date: e.target.value })
                                      }
                                      aria-invalid={Boolean(errors[`event_${evt.id}_date`])}
                                      className={inputClass(
                                        Boolean(errors[`event_${evt.id}_date`]),
                                        "px-3.5 py-2.5"
                                      )}
                                    />
                                    {renderError(`event_${evt.id}_date`)}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                                      Event Time <span className="text-[#720E16]">*</span>
                                    </label>
                                    <input
                                      type="time"
                                      data-field={`event_${evt.id}_time`}
                                      value={evt.time}
                                      onChange={(e) =>
                                        updateEvent(evt.id, { time: e.target.value })
                                      }
                                      aria-invalid={Boolean(errors[`event_${evt.id}_time`])}
                                      className={inputClass(
                                        Boolean(errors[`event_${evt.id}_time`]),
                                        "px-3.5 py-2.5"
                                      )}
                                    />
                                    {renderError(`event_${evt.id}_time`)}
                                  </div>
                                  <div>
                                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                                      Venue / Address <span className="text-[#720E16]">*</span>
                                    </label>
                                    <input
                                      type="text"
                                      data-field={`event_${evt.id}_venue`}
                                      value={evt.venue}
                                      onChange={(e) =>
                                        updateEvent(evt.id, { venue: e.target.value })
                                      }
                                      placeholder="Venue / Address"
                                      aria-invalid={Boolean(errors[`event_${evt.id}_venue`])}
                                      className={inputClass(
                                        Boolean(errors[`event_${evt.id}_venue`]),
                                        "px-3.5 py-2.5"
                                      )}
                                    />
                                    {renderError(`event_${evt.id}_venue`)}
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                                    Google Maps Link{" "}
                                    <span className="text-stone-400 font-normal">(Optional)</span>
                                  </label>
                                  <input
                                    type="url"
                                    data-field={`event_${evt.id}_mapLink`}
                                    value={evt.mapLink}
                                    onChange={(e) =>
                                      updateEvent(evt.id, { mapLink: e.target.value })
                                    }
                                    placeholder="Google Maps Link (Optional)"
                                    aria-invalid={Boolean(errors[`event_${evt.id}_mapLink`])}
                                    className={inputClass(
                                      Boolean(errors[`event_${evt.id}_mapLink`]),
                                      "px-3.5 py-2.5"
                                    )}
                                  />
                                  {renderError(`event_${evt.id}_mapLink`)}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={addEvent}
                          className="w-full py-3.5 rounded-2xl border border-dashed border-[#720E16]/40 hover:border-[#720E16] hover:bg-[#FAF4EB]/50 text-[#720E16] font-bold text-sm transition cursor-pointer"
                        >
                          + Add Another Event
                        </button>
                      </div>
                    )}

                    {/* Background Music Accordion Body */}
                {activeStep === "music" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-5">
                        <p className="text-sm text-stone-600 font-normal pt-2">
                          Choose background music or upload your own custom song.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {(
                            [
                              { id: "default", label: "Default Music" },
                              { id: "custom", label: "Upload Custom Song" },
                              { id: "none", label: "No Music" },
                            ] as const
                          ).map((opt) => {
                            const active = backgroundMusic.mode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateBackgroundMusic({ mode: opt.id })}
                                className={`py-3 px-4 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                                  active
                                    ? "bg-[#FAF4EB] border-[#720E16] text-[#720E16] shadow-xs"
                                    : "bg-white border-[#EADBCE] text-stone-700 hover:bg-stone-50"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        {backgroundMusic.mode === "default" && (
                          <div className="p-4 rounded-2xl border border-[#EADBCE] bg-[#FAF4EB]/40 space-y-2.5">
                            {defaultSiteMusic.fileUrl ? (
                              <>
                                <div className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                                  <Music className="w-4 h-4 text-[#720E16] shrink-0" />
                                  <span className="truncate">{defaultSiteMusic.fileName}</span>
                                </div>
                                <audio
                                  controls
                                  src={defaultSiteMusic.fileUrl}
                                  className="w-full h-10"
                                />
                              </>
                            ) : (
                              <p className="text-xs text-stone-500">
                                Default website music will play automatically when configured by admin.
                              </p>
                            )}
                          </div>
                        )}

                        {backgroundMusic.mode === "custom" && (
                          <div>
                            <div
                              data-field="customMusic"
                              tabIndex={-1}
                              className={`p-4 rounded-2xl border border-dashed bg-[#FAF4EB]/40 space-y-3 outline-none ${
                                errors.customMusic || musicUploadError ? "border-rose-500" : "border-[#720E16]/40"
                              }`}
                            >
                              {backgroundMusic.fileUrl ? (
                                <div className="space-y-3">
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <Music className="w-4 h-4 text-[#720E16] shrink-0" />
                                      <span className="text-sm font-semibold text-stone-800 truncate">
                                        {backgroundMusic.fileName}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBackgroundMusic({ fileName: "", fileUrl: "" })
                                      }
                                      className="text-xs text-stone-500 hover:text-[#720E16] flex items-center gap-1 shrink-0 cursor-pointer"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                      Remove
                                    </button>
                                  </div>
                                  <audio
                                    controls
                                    src={backgroundMusic.fileUrl}
                                    className="w-full h-10"
                                  />
                                </div>
                              ) : (
                                <div className="text-center py-4 space-y-2">
                                  <Music className="w-7 h-7 text-[#720E16] mx-auto" />
                                  <p className="text-sm font-medium text-stone-700">
                                    {uploadingMusic ? "Uploading your wedding song..." : "Upload your wedding song"}
                                  </p>
                                  <label className="inline-flex items-center justify-center px-5 py-2 rounded-full border border-[#720E16]/40 text-[#720E16] hover:bg-white text-sm font-semibold transition cursor-pointer">
                                    <span>{uploadingMusic ? "Uploading..." : "Choose Audio File"}</span>
                                    <input
                                      type="file"
                                      accept="audio/*,.mp3,.wav,.m4a,.ogg"
                                      className="hidden"
                                      disabled={uploadingMusic}
                                      onChange={(e) => {
                                        handleMusicUpload(e.target.files?.[0]);
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <p className="text-xs text-stone-400">
                                    MP3, WAV, M4A, OGG supported (max 15MB)
                                  </p>
                                </div>
                              )}
                            </div>
                            {musicUploadError && (
                              <p className="mt-1.5 text-xs font-medium text-rose-600">
                                {musicUploadError}
                              </p>
                            )}
                            {renderError("customMusic")}
                          </div>
                        )}
                      </div>
                    )}

                    {/* RSVP / Message Accordion Body */}
                {activeStep === "rsvp" && (
                  <div className="px-5 sm:px-7 pb-7 pt-5 space-y-5">
                        {/* Guest RSVP Toggle Card */}
                        <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAF4EB]/60 border border-[#EADBCE]">
                          <div>
                            <div className="text-sm font-bold text-stone-900">
                              Guest RSVP
                            </div>
                            <p className="text-xs text-stone-500 mt-0.5">
                              Let guests confirm whether they&apos;re coming, right on your invitation website.
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="text-xs font-semibold text-stone-600">
                              {rsvpInfo.enabled ? "On" : "Off"}
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={rsvpInfo.enabled}
                              onClick={() =>
                                updateRsvpInfo({ enabled: !rsvpInfo.enabled })
                              }
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                                rsvpInfo.enabled ? "bg-[#720E16]" : "bg-stone-300"
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-xs ${
                                  rsvpInfo.enabled ? "translate-x-6" : "translate-x-1"
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-stone-500">
                          Add any info you&apos;d like your guests to see.
                        </p>

                        <div>
                          <label className="block text-sm font-semibold text-stone-800 mb-1.5">
                            Message for your guests
                          </label>
                          <textarea
                            rows={4}
                            value={rsvpInfo.message}
                            onChange={(e) =>
                              updateRsvpInfo({ message: e.target.value })
                            }
                            placeholder="e.g. Kindly RSVP by 1st May. Contact: +91 98765 43210"
                            className="w-full px-4 py-3 rounded-xl border border-[#EADBCE] bg-white text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#720E16]/20 focus:border-[#720E16] transition resize-y"
                          />
                        </div>
                      </div>
                    )}
              </div>

              {/* Wizard Footer Inside Card */}
              <div className="px-5 sm:px-7 py-4 bg-[#FAF4EB]/60 border-t border-[#EADBCE] flex flex-wrap items-center justify-between gap-3">
                <div>
                  {activeStepIndex > 0 ? (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs sm:text-sm font-semibold text-stone-700 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 text-[#720E16]" />
                      <span>Previous</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => router.back()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-600 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs sm:text-sm font-semibold text-stone-800 transition cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-[#720E16]" />
                    <span>Preview</span>
                  </button>

                  {activeStepIndex < ACCORDION_ITEMS.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#720E16] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition cursor-pointer"
                    >
                      <span>Next Step</span>
                      <ChevronRight className="w-4 h-4 text-[#EDD08D]" />
                    </button>
                  ) : hasPurchased ? (
                    <button
                      type="button"
                      onClick={handlePublishCard}
                      disabled={publishing}
                      className="px-6 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {publishing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Publishing...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Save &amp; Publish Live Card</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const { isValid, firstInvalidStep, firstStepErrors } = validateAllSteps();
                        if (!isValid && firstInvalidStep) {
                          setOpenSection(firstInvalidStep);
                          focusFirstError(firstStepErrors);
                          return;
                        }
                        setShowBuyModal(true);
                      }}
                      className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#DFB76C] via-[#EDD08D] to-[#D5A958] hover:brightness-105 text-[#42050D] text-xs sm:text-sm font-bold shadow-md transition cursor-pointer"
                    >
                      Buy &amp; Publish (₹{template?.price || 399})
                    </button>
                  )}
                </div>
              </div>
            </div>
              </>
            )}

            {publishError && (
              <div className="mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium text-center">
                {publishError}
              </div>
            )}

            {publishedUrl && (
              <div className="mt-5 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <p className="text-sm font-bold text-emerald-900">
                  {template?.format === "pdf"
                    ? "🎉 Aapka Wedding Card PDF Taiyar Hai!"
                    : "🎉 Aapka Wedding Card Live Publish Ho Gaya Hai!"}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {template?.format === "pdf" ? (
                    <>
                      <button
                        type="button"
                        disabled={downloadingPdf || sharingPdf}
                        onClick={handleDownloadPublishedPdf}
                        className="px-6 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {downloadingPdf ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{downloadingPdf ? "Generating PDF..." : "Download PDF"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingPdf || sharingPdf}
                        onClick={handleSharePublishedPdf}
                        className="px-6 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {sharingPdf ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        <span>{sharingPdf ? "Preparing PDF..." : "Share PDF"}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <a
                        href={publishedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Live Card</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleWhatsAppShare}
                        className="px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1DAA54] text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.16.07.14.12.31.02.5-.1.19-.15.31-.29.48-.14.17-.31.38-.44.51-.14.14-.3.3-.13.59.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
                        </svg>
                        <span>Share on WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNativeShare}
                        className="px-5 py-2.5 rounded-full bg-[#720E16] hover:bg-[#5A0910] text-white text-xs font-bold shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="px-5 py-2.5 rounded-full bg-white border border-emerald-300 hover:bg-emerald-100/50 text-emerald-800 text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedShareLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Link Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                  <Link
                    href="/dashboard"
                    className="px-5 py-2.5 rounded-full bg-white border border-emerald-300 hover:bg-emerald-100/50 text-emerald-800 text-xs font-bold transition"
                  >
                    Go to Dashboard
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <PublicFooter />

      {/* Buy Now / Publish Modal */}
      <RazorpayCheckoutModal
        isOpen={showBuyModal}
        onClose={() => setShowBuyModal(false)}
        onSuccess={() => setHasPurchased(true)}
        template={{
          title: template?.name || slug,
          slug: template?.slug || slug,
          price: template?.price || 399,
          format: template?.format || "website",
          thumbnail: template?.thumbnail,
        }}
      />
    </div>
  );
}

function CustomizeContentWrapper({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  return <CustomizeContent slug={slug} />;
}

export default function CustomizePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center">
          <Sparkles className="w-7 h-7 animate-spin text-[#720E16]" />
        </div>
      }
    >
      <CustomizeContentWrapper params={params} />
    </Suspense>
  );
}
