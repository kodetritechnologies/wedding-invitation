"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  CalendarHeart,
  UserCheck,
  PlusCircle,
  ExternalLink,
  ChevronRight,
  MapPin,
  Calendar,
  Loader2,
  ShoppingBag,
  Sparkles,
  Share2,
  Copy,
  Check,
  X,
  MessageCircle,
  Send,
  Mail,
} from "lucide-react";

interface WeddingItem {
  _id: string;
  title: string;
  brideName: string;
  groomName: string;
  weddingDate: string;
  venue: string;
  slug: string;
  status: string;
}

interface PurchasedOrderItem {
  _id: string;
  orderId: string;
  templateSlug: string;
  templateTitle: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
}

export default function DashboardOverviewPage() {
  const [weddings, setWeddings] = useState<WeddingItem[]>([]);
  const [orders, setOrders] = useState<PurchasedOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareWedding, setShareWedding] = useState<WeddingItem | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_auth_token") || localStorage.getItem("token")
            : null;
        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const [resWeddings, resOrders] = await Promise.all([
          fetch("/api/admin/weddings", { headers, credentials: "include" }),
          fetch("/api/orders/my-orders", { headers, credentials: "include" }),
        ]);

        if (resWeddings.ok) {
          const dataW = await resWeddings.json();
          setWeddings(dataW.weddings || []);
        }
        if (resOrders.ok) {
          const dataO = await resOrders.json();
          setOrders(dataO.orders || []);
        }
      } catch (err) {
        console.error("Failed to load dashboard metrics", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const totalWeddings = weddings.length;
  const publishedWeddings = weddings.filter((w) => w.status === "published").length;
  const draftWeddings = weddings.filter((w) => w.status !== "published").length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin text-rose-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900 tracking-tight">
          Dashboard
        </h1>

        <Link
          href="/dashboard/weddings"
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs rounded-xl shadow-xs transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Create Wedding Card</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <CalendarHeart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Total Wedding Cards
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">
              {totalWeddings}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Live Published Cards
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">
              {publishedWeddings}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Draft Cards
            </p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">
              {draftWeddings}
            </p>
          </div>
        </div>
      </div>

      {/* Purchased Templates Section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-rose-600" />
            <h2 className="text-sm font-bold text-gray-900">
              My Purchased Templates
            </h2>
          </div>
          <Link
            href="/templates"
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            <span>Browse Templates</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-gray-600">
              No purchased templates yet
            </p>
            <Link
              href="/templates"
              className="inline-block mt-1 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg"
            >
              Explore Wedding Templates
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {orders.map((order) => {
              const purchasedDate = order.createdAt
                ? new Date(order.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—";

              return (
                <div
                  key={order._id}
                  className="p-4 hover:bg-gray-50 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-sm font-bold text-gray-900">
                        {order.templateTitle}
                      </h3>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Paid &bull; ₹{order.amount}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Order: {order.orderId}</span>
                      <span>Purchased: {purchasedDate}</span>
                    </div>
                  </div>

                  <Link
                    href={`/customize/${encodeURIComponent(order.templateSlug)}`}
                    className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Customize Card</span>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Wedding Cards Table / List (10 Items) */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Recent Wedding Cards</h2>
          <Link
            href="/dashboard/weddings"
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
          >
            <span>View All Cards</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {weddings.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 mx-auto flex items-center justify-center">
              <CalendarHeart className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-gray-700">No wedding cards yet</p>
            <Link
              href="/dashboard/weddings"
              className="inline-block mt-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium rounded-lg shadow-sm"
            >
              Create First Wedding Card
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {weddings.slice(0, 10).map((wedding) => {
              const formattedDate = wedding.weddingDate
                ? new Date(wedding.weddingDate).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "—";

              return (
                <div
                  key={wedding._id}
                  className="p-4 hover:bg-gray-50 transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-sm font-bold text-gray-900">
                        {wedding.brideName} &amp; {wedding.groomName}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                          wedding.status === "published"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {wedding.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {formattedDate}
                      </span>
                      {wedding.venue && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {wedding.venue}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {wedding.slug && (
                      <>
                        <a
                          href={`/w/${wedding.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-100 flex items-center gap-1.5"
                        >
                          <span>Preview</span>
                          <ExternalLink className="w-3 h-3 text-gray-400" />
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            setShareWedding(wedding);
                            setCopiedLink(false);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>Share</span>
                        </button>
                      </>
                    )}

                    <Link
                      href={`/dashboard/weddings/${wedding._id}`}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-medium flex items-center gap-1"
                    >
                      <span>RSVP Details</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Share Wedding Invitation Modal */}
      {shareWedding && shareWedding.slug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-5 relative">
            <button
              type="button"
              onClick={() => setShareWedding(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              aria-label="Close share modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Share Invitation
              </span>
              <h3 className="text-lg font-bold text-gray-900 mt-1.5">
                {shareWedding.brideName} &amp; {shareWedding.groomName}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Apne mehmano aur parivar ke saath WhatsApp ya kisi bhi platform par share karein.
              </p>
            </div>

            {(() => {
              const shareUrl =
                typeof window !== "undefined"
                  ? `${window.location.origin}/w/${shareWedding.slug}`
                  : `/w/${shareWedding.slug}`;
              const shareText = `You are cordially invited to the wedding of ${shareWedding.brideName} & ${shareWedding.groomName}! View our digital invitation:`;
              const encodedUrl = encodeURIComponent(shareUrl);
              const encodedText = encodeURIComponent(`${shareText} ${shareUrl}`);

              return (
                <div className="space-y-4">
                  {/* Copy Link Box */}
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-gray-50 border border-gray-200">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="flex-1 bg-transparent text-xs text-gray-700 px-2 focus:outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(shareUrl);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Platform Share Buttons */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={`https://wa.me/?text=${encodedText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(shareText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>Telegram</span>
                    </a>

                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Facebook</span>
                    </a>

                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodedUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>X (Twitter)</span>
                    </a>

                    <a
                      href={`mailto:?subject=${encodeURIComponent(`Wedding Invitation: ${shareWedding.brideName} & ${shareWedding.groomName}`)}&body=${encodedText}`}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold transition"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Email</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.share) {
                          navigator
                            .share({
                              title: `${shareWedding.brideName} & ${shareWedding.groomName} Wedding`,
                              text: shareText,
                              url: shareUrl,
                            })
                            .catch(() => {});
                        } else {
                          navigator.clipboard?.writeText(shareUrl);
                          setCopiedLink(true);
                          setTimeout(() => setCopiedLink(false), 2000);
                        }
                      }}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>More Apps</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
