"use client";

import { useEffect, useState, useMemo } from "react";
import { Search, Loader2, Trash2 } from "lucide-react";
import { notify } from "@/lib/toast";

interface AdminRecord {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
}

export default function ClientsPage() {
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchClients() {
      try {
        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("shaadi_super_admin_token")
            : null;

        const headers: Record<string, string> = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch("/api/admin/overview", {
          headers,
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          setAdmins(data.recentAdmins || []);
        }
      } catch (err) {
        console.error("Failed to load clients", err);
      } finally {
        setLoading(false);
      }
    }

    fetchClients();
  }, []);

  const filteredAdmins = useMemo(() => {
    return admins.filter((adm) => {
      const query = searchQuery.toLowerCase();
      return (
        adm.name.toLowerCase().includes(query) ||
        adm.email.toLowerCase().includes(query)
      );
    });
  }, [admins, searchQuery]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete client "${name}"?`)) {
      return;
    }

    try {
      setDeletingId(id);
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("shaadi_super_admin_token")
          : null;

      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "DELETE",
        headers,
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify.error(data.error || "Failed to delete client");
        return;
      }

      setAdmins((prev) => prev.filter((item) => item._id !== id));
      notify.success("Client deleted successfully");
    } catch (err) {
      console.error("Failed to delete client", err);
      notify.error("Failed to delete client");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Registered Clients</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Wedding planners, event managers, and designers using Mangal Patrika.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients..."
              className="pl-9 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {filteredAdmins.length === 0 ? (
          <div className="p-12 text-center text-xs text-zinc-500">
            No clients found matching the query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-zinc-950 text-zinc-400 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Client Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4 text-right">Joined</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredAdmins.map((adm) => (
                  <tr key={adm._id} className="hover:bg-zinc-800/40">
                    <td className="py-3 px-4 font-medium text-white">{adm.name}</td>
                    <td className="py-3 px-4  text-zinc-400">{adm.email}</td>
                    <td className="py-3 px-4 text-right text-zinc-400">
                      {new Date(adm.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(adm._id, adm.name)}
                        disabled={deletingId === adm._id}
                        title="Delete client"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-950/70 hover:bg-rose-900 text-rose-300 border border-rose-800/70 text-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingId === adm._id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
