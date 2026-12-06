"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt, Loader2, ExternalLink, CheckCircle2, Clock, XCircle, Printer, X } from "lucide-react";

interface OrderItem {
  _id: string;
  orderNumber?: string;
  orderId?: string;
  payment?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  };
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
  const [receiptOrder, setReceiptOrder] = useState<OrderItem | null>(null);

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
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-[#6B0D14] tracking-tight">
            Orders &amp; Receipts
          </h1>
          <div className="hidden sm:block h-[1.5px] w-16 bg-gradient-to-r from-[#D6A64B] to-transparent" />
        </div>
        {orders.length > 0 && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#EADBCE] bg-white hover:bg-[#FAF4EB] text-xs font-semibold text-[#6B0D14] shadow-xs transition cursor-pointer self-start sm:self-auto"
          >
            <Printer className="w-3.5 h-3.5 text-[#D6A64B]" />
            <span>Print Statement</span>
          </button>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EADBCE] p-10 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] flex items-center justify-center">
            <Receipt className="w-5 h-5 text-[#D6A64B]" />
          </div>
          <h2 className="text-lg font-semibold text-stone-900">No orders yet</h2>
          <Link
            href="/templates"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] border border-[#D6A64B]/50 text-xs sm:text-sm font-semibold transition"
          >
            Browse Templates
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#EADBCE] shadow-xs overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#6B0D14] via-[#D6A64B] to-[#6B0D14]" />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF4EB]/80 border-b border-[#EADBCE] text-[11px] font-semibold uppercase tracking-wider text-[#6B0D14]">
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Template</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60">
                {orders.map((order) => {
                  const isPaid =
                    order.status === "paid" ||
                    order.status === "completed" ||
                    order.status === "captured";
                  const isFailed = order.status === "failed";
                  const displayId =
                    order.orderNumber ||
                    order.orderId ||
                    order.payment?.razorpayOrderId ||
                    order._id.slice(-8).toUpperCase();

                  return (
                    <tr key={order._id} className="hover:bg-[#FAF4EB]/40 transition">
                      <td className="py-3.5 px-4 font-mono font-semibold text-stone-700 whitespace-nowrap">
                        #{displayId}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-2 min-w-[180px]">
                          <span className="font-semibold text-stone-900">
                            {order.templateTitle || order.templateSlug || "Wedding Invitation Template"}
                          </span>
                          {order.format && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FAF4EB] text-[#6B0D14] border border-[#EADBCE] text-[10px] font-bold uppercase">
                              {order.format}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-stone-600 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-[#6B0D14] whitespace-nowrap">
                        ₹{order.amount}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(order)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5 text-[#720E16]" />
                            <span>Receipt</span>
                          </button>
                          {order.templateSlug ? (
                            <Link
                              href={`/customize/${encodeURIComponent(order.templateSlug)}`}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#6B0D14] hover:bg-[#5A0A10] text-[#FFF3DA] border border-[#D6A64B]/50 text-xs font-semibold transition"
                            >
                              <span>Customize</span>
                              <ExternalLink className="w-3 h-3 text-[#EBB95E]" />
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-[#2A1715]">
                  Payment Receipt
                </h3>
                <p className="text-xs text-stone-500">
                  Mangal Patrika • Official Order Summary
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="p-1.5 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-stone-500">Order ID</span>
                <span className="font-mono font-semibold text-stone-900">
                  {receiptOrder.orderNumber || receiptOrder.orderId || receiptOrder._id}
                </span>
              </div>
              {receiptOrder.payment?.razorpayPaymentId && (
                <div className="flex justify-between">
                  <span className="text-stone-500">Payment ID</span>
                  <span className="font-mono text-xs text-stone-800">
                    {receiptOrder.payment.razorpayPaymentId}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500">Template</span>
                <span className="font-semibold text-stone-900">
                  {receiptOrder.templateTitle || receiptOrder.templateSlug || "Wedding Template"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Date</span>
                <span className="text-stone-800">
                  {new Date(receiptOrder.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Status</span>
                <span className="font-bold uppercase text-xs text-emerald-700">
                  {receiptOrder.status}
                </span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-3 text-base font-black text-[#720E16]">
                <span>Total Paid</span>
                <span>₹{receiptOrder.amount}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-[#720E16] hover:bg-[#50080E] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF Receipt</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

