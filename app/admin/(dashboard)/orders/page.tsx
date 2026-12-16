"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { notify } from "@/lib/toast";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  Loader2,
  IndianRupee,
  CheckCircle2,
  Clock,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface OrderItem {
  _id: string;
  orderId: string;
  payment?: {
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
  };
  templateTitle: string;
  templateSlug: string;
  amount: number;
  currency: string;
  status: "created" | "paid" | "failed";
  customer: {
    name: string;
    phone?: string;
    email?: string;
  };
  createdAt: string;
}

const ITEMS_PER_PAGE = 20;

function parsePageParam(raw: string | null): number {
  const n = raw ? Number.parseInt(raw, 10) : 1;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function AdminOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPage = parsePageParam(searchParams?.get("page") ?? null);
  const initialSearch = searchParams?.get("search") ?? "";
  const initialStatus = searchParams?.get("status") ?? "all";

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    paidOrdersCount: 0,
    pendingOrdersCount: 0,
    failedOrdersCount: 0,
    totalOrdersCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const didMountRef = useRef(false);

  const getAuthHeaders = () => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("shaadi_super_admin_token")
        : null;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  const loadOrders = async (targetPage = page, isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const headers = getAuthHeaders();
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(ITEMS_PER_PAGE),
      });
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`/api/admin/orders?${params.toString()}`, {
        headers,
        credentials: "include",
      });

      const data = await res.json();
      if (data.success) {
        setOrders(data.orders || []);
        if (data.pagination) {
          setTotalPages(data.pagination.totalPages || 1);
          setTotalRecords(data.pagination.total || 0);
        }
        if (data.stats) {
          setStats(data.stats);
        }
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      loadOrders(page);
      return;
    }
    const debounceTimer = setTimeout(() => {
      setPage(1);
      loadOrders(1);
    }, 300);

    return () => clearTimeout(debounceTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", String(page));
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    router.replace(qs ? `/admin/orders?${qs}` : "/admin/orders", { scroll: false });
  }, [page, statusFilter, search, router]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      setPage(newPage);
      loadOrders(newPage);
    }
  };

  const handleDelete = async (id: string, orderId: string) => {
    if (!confirm(`Are you sure you want to delete order "${orderId}"?`)) {
      return;
    }

    try {
      setDeletingId(id);
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify.error(data.error || "Failed to delete order");
        return;
      }

      if (orders.length === 1 && page > 1) {
        const prevPage = page - 1;
        setPage(prevPage);
        await loadOrders(prevPage, true);
      } else {
        await loadOrders(page, true);
      }
      notify.success("Order deleted successfully");
    } catch (err) {
      console.error("Failed to delete order", err);
      notify.error("Failed to delete order");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-800/80">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 rounded-xl border border-amber-500/20 text-amber-400">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Customer Orders
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Live records of all template purchases, payment confirmations, and customer details
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadOrders(page, true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-2 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-amber-400" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold block">
              Total Revenue
            </span>
            <span className="text-xl font-bold  text-white mt-0.5 block">
              ₹{stats.totalRevenue.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Paid Orders */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold block">
              Paid Orders
            </span>
            <span className="text-xl font-bold text-emerald-400 mt-0.5 block">
              {stats.paidOrdersCount}
            </span>
          </div>
        </div>

        {/* Pending Orders */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold block">
              Pending Checkouts
            </span>
            <span className="text-xl font-bold text-amber-400 mt-0.5 block">
              {stats.pendingOrdersCount}
            </span>
          </div>
        </div>

        {/* Total Checkouts */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold block">
              Total Initiated
            </span>
            <span className="text-xl font-bold text-zinc-200 mt-0.5 block">
              {stats.totalOrdersCount}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Customer name, Phone, Order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9.5 pr-4 py-2 text-xs rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 transition"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-auto px-3 py-2 text-xs rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-amber-500 transition cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="created">Pending / Created</option>
            <option value="failed">Failed</option>
          </select>

        </div>
      </div>

      {/* Orders Table Container */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs text-zinc-400">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-16 text-center space-y-2">
            <ShoppingBag className="w-10 h-10 text-zinc-600 mx-auto stroke-[1.5]" />
            <p className="text-sm font-semibold text-zinc-300">No orders found</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              {search || statusFilter !== "all"
                ? "Try clearing your filters or search keyword."
                : "When customers purchase templates on the storefront, their orders will appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-400 bg-zinc-950/70">
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Order ID</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Customer</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Template</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Amount</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Razorpay Payment ID</th>
                  <th className="py-3.5 px-4 text-right font-semibold whitespace-nowrap">Date &amp; Time</th>
                  <th className="py-3.5 px-4 text-right font-semibold whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {orders.map((ord) => {
                  const d = new Date(ord.createdAt);
                  const datePart = d.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  });
                  const timePart = d.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  return (
                  <tr key={ord._id} className="hover:bg-zinc-800/30 transition align-middle">
                    {/* Order ID */}
                    <td className="py-3.5 px-4 font-mono text-[11px] font-semibold text-zinc-200 whitespace-nowrap">
                      {ord.orderId}
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4 min-w-[160px]">
                      <div className="font-semibold text-white">
                        {ord.customer?.name?.trim() || "Guest / Unknown"}
                      </div>
                      {ord.customer?.phone && (
                        <div className="text-[11px] text-zinc-400 whitespace-nowrap">{ord.customer.phone}</div>
                      )}
                      {ord.customer?.email && (
                        <div className="text-[10px] text-zinc-500 truncate max-w-[200px]">
                          {ord.customer.email}
                        </div>
                      )}
                    </td>

                    {/* Template */}
                    <td className="py-3.5 px-4 text-zinc-300 font-medium min-w-[180px] max-w-[240px]">
                      <span className="line-clamp-2">{ord.templateTitle || ord.templateSlug || "—"}</span>
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 font-bold text-amber-400 whitespace-nowrap">
                      ₹{ord.amount}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          ord.status === "paid"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : ord.status === "failed"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                            : "bg-zinc-800 text-zinc-400 border border-zinc-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            ord.status === "paid"
                              ? "bg-emerald-400"
                              : ord.status === "failed"
                              ? "bg-rose-400"
                              : "bg-zinc-500"
                          }`}
                        />
                        <span className="capitalize">{ord.status}</span>
                      </span>
                    </td>

                    {/* Razorpay Payment ID */}
                    <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                      {ord.payment?.razorpayPaymentId || "—"}
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 text-right text-zinc-400 text-[11px] whitespace-nowrap">
                      <div className="text-zinc-300">{datePart}</div>
                      <div className="text-[10px] text-zinc-500">{timePart}</div>
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDelete(ord._id, ord.orderId)}
                        disabled={deletingId === ord._id}
                        title="Delete order"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/70 text-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingId === ord._id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalRecords > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-400">
          <p>
            Showing{" "}
            <span className="font-semibold text-zinc-200">
              {(page - 1) * ITEMS_PER_PAGE + 1}
            </span>
            –
            <span className="font-semibold text-zinc-200">
              {Math.min(page * ITEMS_PER_PAGE, totalRecords)}
            </span>{" "}
            of <span className="font-semibold text-zinc-200">{totalRecords}</span> orders
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <span className="px-2.5 py-1.5 text-zinc-300 font-semibold">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 flex items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-amber-500" />
        </div>
      }
    >
      <AdminOrdersContent />
    </Suspense>
  );
}
