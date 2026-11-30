"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt, Loader2, ExternalLink, CheckCircle2, Clock, XCircle, Printer } from "lucide-react";

interface OrderItem {
  _id: string;
  orderNumber?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  templateSlug?: string;
  templateTitle?: string;
  format?: string;
  amount: number;
  currency?: string;
  status: string;
  createdAt: string;
}

export default function DashboardOrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
            : null;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("/api/orders/my-orders", {
          headers,
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.orders)) {
            setOrders(data.orders);
          }
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#720E16]" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#720E16]">Orders &amp; Receipts</h1>
          <p className="text-sm text-stone-600 mt-1">
            Aapke khareede hue templates, payment status aur receipts ki poori history.
          </p>
        </div>
        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D6A64B]/50 bg-white hover:bg-[#FAF4EB] text-xs font-semibold text-[#720E16] transition cursor-pointer self-start sm:self-auto"
          >
            <Printer className="w-4 h-4" />
            <span>Print Statement</span>
          </button>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#D6A64B]/30 p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#720E16]/10 text-[#720E16] flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Abhi koi order nahi hai</h2>
          <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
            Jab aap koi wedding invitation template purchase karenge, to uski order details aur receipt yahan dikhengi.
          </p>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-white text-xs sm:text-sm font-semibold transition"
          >
            Browse Templates
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isPaid = order.status === "paid" || order.status === "completed" || order.status === "captured";
            const isFailed = order.status === "failed";
            const displayId = order.orderNumber || order.razorpayOrderId || order._id.slice(-8).toUpperCase();

            return (
              <div
                key={order._id}
                className="bg-white rounded-2xl border border-[#D6A64B]/30 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-stone-500">#{displayId}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        isPaid
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : isFailed
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : isFailed ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {order.status}
                    </span>
                    {order.format && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF4EB] text-[#720E16] text-[10px] font-bold uppercase">
                        {order.format}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-sm sm:text-base text-stone-900">
                    {order.templateTitle || order.templateSlug || "Wedding Invitation Template"}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                    <span>
                      Date: {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                    {order.razorpayPaymentId && (
                      <span className="font-mono text-[11px]">Pay ID: {order.razorpayPaymentId}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-stone-100">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-stone-400">Amount</p>
                    <p className="text-lg font-black text-[#720E16]">₹{order.amount}</p>
                  </div>

                  {order.templateSlug && (
                    <Link
                      href={`/customize/${encodeURIComponent(order.templateSlug)}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#720E16] hover:bg-[#5A0910] text-white text-xs font-semibold transition shrink-0"
                    >
                      <span>Customize</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

