"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthContext";
import {
  X,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowRight,
  ExternalLink,
  Lock,
} from "lucide-react";

interface TemplateInfo {
  title: string;
  slug: string;
  price: number;
  format?: string;
  thumbnail?: string;
}

interface RazorpayCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: TemplateInfo | null;
  onSuccess?: (details: any) => void;
}

// Helper to dynamically load the Razorpay checkout.js script
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function RazorpayCheckoutModal({
  isOpen,
  onClose,
  template,
  onSuccess,
}: RazorpayCheckoutModalProps) {
  const { setUser, refreshUser } = useAuth();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const [loadingConfig, setLoadingConfig] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<{
    isActive: boolean;
    mode: "test" | "live";
    keyId: string;
    currency: string;
    demoAvailable?: boolean;
  } | null>(null);
  const [siteBranding, setSiteBranding] = useState<{
    siteName: string;
    logoUrl: string;
  }>({
    siteName: "Mangal Patrika",
    logoUrl: "/uploads/templates/header-logo.webp",
  });

  const [processing, setProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [completedOrder, setCompletedOrder] = useState<any | null>(null);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Load gateway status when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      setFieldErrors({});
      setCompletedOrder(null);
      setLoadingConfig(true);
      fetch("/api/payment/config")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setPaymentConfig({
              isActive: data.isActive,
              mode: data.mode,
              keyId: data.keyId,
              currency: data.currency || "INR",
              demoAvailable: Boolean(data.demoAvailable),
            });
          }
        })
        .catch(() => {
          setErrorMessage("Failed to load payment configuration");
        })
        .finally(() => {
          setLoadingConfig(false);
        });

      // Pre-load Razorpay script
      loadRazorpayScript();

      // Load site branding logo & name for checkout modal & Razorpay popup
      fetch("/api/public/settings")
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.success && data.settings) {
            setSiteBranding({
              siteName: data.settings.siteName || "Mangal Patrika",
              logoUrl: data.settings.logoUrl || "/uploads/templates/header-logo.webp",
            });
          }
        })
        .catch(() => {
          // keep default branding
        });

      // Prefill customer details if already logged in via httpOnly cookie
      fetch("/api/auth/me", { credentials: "include" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const u = data?.user || data?.admin;
          if (u) {
            if (u.name) setCustomerName((prev) => prev || u.name);
            if (u.phone) setCustomerPhone((prev) => prev || u.phone);
            if (
              u.email &&
              !String(u.email).endsWith("@guest.mangalpatrika.in") &&
              !String(u.email).endsWith("@guest.Mangal Patrika.in")
            ) {
              setCustomerEmail((prev) => prev || u.email);
            }
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [isOpen]);

  if (!isOpen || !template) return null;

  const price = template.price || 499;

  const processPayment = async (useDemo = false) => {
    setErrorMessage(null);

    const nextErrors: Record<string, string> = {};
    const trimmedName = customerName.trim();
    const digitsPhone = customerPhone.replace(/\D/g, "");
    const trimmedEmail = customerEmail.trim();

    if (!trimmedName) {
      nextErrors.customerName = "Please enter your name / couple name.";
    } else if (trimmedName.length < 3) {
      nextErrors.customerName = "Name must be at least 3 characters.";
    }

    if (!digitsPhone) {
      nextErrors.customerPhone = "WhatsApp mobile number is required.";
    } else if (digitsPhone.length !== 10) {
      nextErrors.customerPhone = "Please enter a valid 10-digit mobile number.";
    }

    if (!trimmedEmail) {
      nextErrors.customerEmail = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.customerEmail = "Please enter a valid email address.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      const el = document.querySelector<HTMLElement>(`[data-checkout-field="${firstKey}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
      return;
    }

    setFieldErrors({});

    try {
      setProcessing(true);

      // 1. Create Order on Backend (cookie session included automatically)
      const orderRes = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          templateSlug: template.slug,
          templateTitle: template.title,
          amount: price,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          useDemo,
        }),
      });

      const orderData = await orderRes.json();

      if (!orderData.success) {
        setErrorMessage(
          orderData.error || "Failed to initiate payment. Please contact support."
        );
        setProcessing(false);
        return;
      }

      // 2. Demo Test Mode fallback when Razorpay keys are not configured
      if (orderData.isDemo) {
        const verifyRes = await fetch("/api/payment/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            isDemo: true,
            dbOrderId: orderData.dbOrderId,
            razorpay_order_id: orderData.orderId,
          }),
        });

        const verifyData = await verifyRes.json();
        if (verifyData.success) {
          if (verifyData.user) {
            setUser({
              id: verifyData.user.id,
              name: verifyData.user.name,
              email: verifyData.user.email,
            });
          } else {
            await refreshUser();
          }
          setCompletedOrder({
            ...verifyData.order,
            razorpayPaymentId:
              verifyData.order?.payment?.razorpayPaymentId ||
              verifyData.order?.razorpayPaymentId ||
              "demo_verified",
          });
          if (onSuccess) {
            onSuccess(verifyData.order);
          }
        } else {
          setErrorMessage(verifyData.error || "Demo payment verification failed.");
        }
        setProcessing(false);
        return;
      }

      // 3. Ensure Razorpay script is loaded for real gateway checkout
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded || !(window as any).Razorpay) {
        setErrorMessage(
          "Could not load Razorpay checkout script. Please check your internet connection."
        );
        setProcessing(false);
        return;
      }

      // 3. Configure Razorpay Standard Checkout Options
      const rawLogo = siteBranding.logoUrl || "/uploads/templates/header-logo.webp";
      const absoluteLogoUrl = /^https?:\/\//i.test(rawLogo)
        ? rawLogo
        : typeof window !== "undefined"
        ? `${window.location.origin}${rawLogo.startsWith("/") ? rawLogo : `/${rawLogo}`}`
        : rawLogo;

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: siteBranding.siteName || "Mangal Patrika",
        description: `Wedding Patrika: ${template.title}`,
        image: absoluteLogoUrl,
        order_id: orderData.orderId,
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
        notes: {
          templateSlug: template.slug,
          internalOrderId: orderData.internalOrderId,
        },
        theme: {
          color: "#720E16",
        },
        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
          backdropclose: false,
          escape: true,
        },
        handler: async function (response: any) {
          try {
            setProcessing(true);
            // 4. Verify payment on Backend
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                dbOrderId: orderData.dbOrderId,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyData.success) {
              if (verifyData.user) {
                setUser({
                  id: verifyData.user.id,
                  name: verifyData.user.name,
                  email: verifyData.user.email,
                });
              } else {
                await refreshUser();
              }
              setCompletedOrder({
                ...verifyData.order,
                razorpayPaymentId: response.razorpay_payment_id,
              });
              if (onSuccess) {
                onSuccess(verifyData.order);
              }
            } else {
              setErrorMessage(
                verifyData.error || "Payment verification failed. Please contact support."
              );
            }
          } catch (err: any) {
            setErrorMessage("Error verifying payment transaction.");
          } finally {
            setProcessing(false);
          }
        },
      };

      const razorpayInstance = new (window as any).Razorpay(options);

      razorpayInstance.on("payment.failed", function (response: any) {
        console.error("Razorpay Payment Failed:", response.error);
        const reason =
          response.error?.description || "Payment failed or was declined by bank.";
        fetch("/api/payment/fail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dbOrderId: orderData.dbOrderId,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId: response.error?.metadata?.payment_id,
            reason,
          }),
        }).catch(() => {});
        setErrorMessage(reason);
        setProcessing(false);
      });

      razorpayInstance.open();
    } catch (error: any) {
      console.error("Payment checkout error:", error);
      setErrorMessage(error?.message || "An unexpected error occurred.");
      setProcessing(false);
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    await processPayment(false);
  };

  return (
    <div className="fixed inset-0 h-dvh overflow-hidden z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 font-sans">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-stone-200 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* ----------------------------------------------------
            SUCCESS STATE: Payment Completed
           ---------------------------------------------------- */}
        {completedOrder ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner ring-4 ring-emerald-50">
              <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Payment Verified &amp; Confirmed
              </span>
              <h3 className="font-bold text-xl text-stone-900 mt-2">
                Order Confirmed!
              </h3>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                Your payment has been received successfully. Your design{" "}
                <strong>{template.title}</strong> is now active.
              </p>
            </div>

            {/* Receipt Details Box */}
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-left text-xs space-y-1.5 font-sans">
              <div className="flex justify-between text-stone-600">
                <span>Order Ref:</span>
                <span className=" font-bold text-stone-900">
                  {completedOrder.orderId}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Razorpay Payment ID:</span>
                <span className=" text-stone-900 text-[11px]">
                  {completedOrder.razorpayPaymentId}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Paid Amount:</span>
                <span className=" font-bold text-emerald-700">
                  ₹{completedOrder.amount || price}
                </span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Customer:</span>
                <span className="font-semibold text-stone-900">{customerName}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2 pt-2">
              <Link
                href={`/customize/${encodeURIComponent(template.slug)}`}
                className="w-full py-3.5 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-[#FFF3DA] font-bold text-xs sm:text-sm text-center shadow-md transition flex items-center justify-center gap-2"
                onClick={onClose}
              >
                <span>Customize Wedding Details Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard"
                className="w-full py-2.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 font-semibold text-xs text-center transition flex items-center justify-center gap-2"
                onClick={onClose}
              >
                <span>View My Orders in Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-xs font-semibold text-stone-500 hover:text-stone-800"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* ----------------------------------------------------
             CHECKOUT FORM
             ---------------------------------------------------- */
          <form onSubmit={handlePayNow} noValidate className="space-y-4">
            {/* Header */}
            <div className="space-y-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={siteBranding.logoUrl}
                alt={siteBranding.siteName}
                className="h-9 w-auto object-contain"
              />
              <h3 className="text-lg font-bold text-stone-900">
                {template.title}
              </h3>
            </div>

            {/* Price Box */}
            <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200/80 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-600">
                Total Payable Amount
              </span>
              <span className="text-2xl font-bold text-[#720E16]">
                ₹{price}
              </span>
            </div>

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Customer Inputs */}
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-stone-700 block mb-1">
                  Your Name / Groom &amp; Bride <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  data-checkout-field="customerName"
                  placeholder="e.g. Rahul Sharma"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearFieldError("customerName");
                  }}
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 transition ${
                    fieldErrors.customerName
                      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500"
                      : "border-stone-200 focus:border-[#720E16] focus:ring-[#720E16]"
                  }`}
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600" role="alert">
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-bold text-stone-700 block mb-1">
                  WhatsApp Mobile Number <span className="text-rose-600">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  data-checkout-field="customerPhone"
                  placeholder="e.g. 9826012345"
                  value={customerPhone}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setCustomerPhone(digitsOnly);
                    clearFieldError("customerPhone");
                  }}
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 transition ${
                    fieldErrors.customerPhone
                      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500"
                      : "border-stone-200 focus:border-[#720E16] focus:ring-[#720E16]"
                  }`}
                />
                {fieldErrors.customerPhone && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600" role="alert">
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-bold text-stone-700 block mb-1">
                  Email Address <span className="text-rose-600">*</span>
                </label>
                <input
                  type="email"
                  data-checkout-field="customerEmail"
                  placeholder="e.g. rahul@example.com"
                  value={customerEmail}
                  onChange={(e) => {
                    setCustomerEmail(e.target.value);
                    clearFieldError("customerEmail");
                  }}
                  aria-invalid={Boolean(fieldErrors.customerEmail)}
                  className={`w-full px-3.5 py-2.5 text-xs rounded-xl border bg-stone-50/50 focus:bg-white focus:outline-none focus:ring-1 transition ${
                    fieldErrors.customerEmail
                      ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500"
                      : "border-stone-200 focus:border-[#720E16] focus:ring-[#720E16]"
                  }`}
                />
                {fieldErrors.customerEmail && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600" role="alert">
                    {fieldErrors.customerEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Gateway Inactive Alert */}
            {paymentConfig && !paymentConfig.isActive && !paymentConfig.demoAvailable && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Payment gateway is currently unavailable.</span>
              </div>
            )}

            {/* Pay Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={processing || loadingConfig}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#720E16] via-[#8B1A24] to-[#5A0910] hover:from-[#5A0910] hover:to-[#42060B] text-[#FFF3DA] font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-200" />
                    <span>Opening Payment Gateway...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-amber-300" />
                    <span>Pay ₹{price}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
