import { useEffect, useState } from "react";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

interface AdminStats {
  totalUsers: number;
  byPlan: { plan: string; count: number }[];
  totalClothes: number;
  totalOutfits: number;
  users: {
    id: number;
    userId: string;
    name: string;
    plan: string;
    trialEndsAt: string | null;
    clothesCount: number;
    outfitsCount: number;
    updatedAt: string | null;
  }[];
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [changing, setChanging] = useState<string | null>(null);

  const changePlan = async (targetUserId: string, plan: string) => {
    setChanging(targetUserId + plan);
    try {
      await fetch("/api/admin/change-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ targetUserId, plan }),
      });
      // Recargar stats
      const r = await fetch("/api/admin/stats", { headers: authHeaders() });
      setStats(await r.json());
    } finally {
      setChanging(null);
    }
  };

  useEffect(() => {
    fetch("/api/admin/stats", { headers: authHeaders() })
      .then(r => {
        if (!r.ok) throw new Error("No autorizado");
        return r.json();
      })
      .then(setStats)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <p className="text-2xl mb-2">🔒</p>
        <p className="text-destructive font-semibold">{error}</p>
      </div>
    </div>
  );

  const planColor = (plan: string) => {
    if (plan === "premium") return "bg-violet-100 text-violet-700";
    if (plan === "trial") return "bg-amber-100 text-amber-700";
    return "bg-gray-100 text-gray-600";
  };

  const planEmoji = (plan: string) => {
    if (plan === "premium") return "👑";
    if (plan === "trial") return "⏳";
    return "🔒";
  };

  const daysLeft = (trialEndsAt: string | null) => {
    if (!trialEndsAt) return null;
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">📊 Panel de Admin</h1>
            <p className="text-sm text-muted-foreground">ClosetIQ — Vista general</p>
          </div>
          <a href="/" className="text-sm text-primary hover:underline">← Volver</a>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total usuarios", value: stats?.totalUsers, emoji: "👥" },
            { label: "Trial", value: stats?.byPlan.find(p => p.plan === "trial")?.count || 0, emoji: "⏳" },
            { label: "Premium", value: stats?.byPlan.find(p => p.plan === "premium")?.count || 0, emoji: "👑" },
            { label: "Free", value: stats?.byPlan.find(p => p.plan === "free")?.count || 0, emoji: "🔒" },
            { label: "Total prendas", value: stats?.totalClothes, emoji: "👗" },
            { label: "Total outfits", value: stats?.totalOutfits, emoji: "✨" },
          ].map((s, i) => (
            <div key={i} className="bg-white dark:bg-zinc-800 rounded-2xl p-4 shadow-sm border border-border">
              <p className="text-2xl mb-1">{s.emoji}</p>
              <p className="text-2xl font-bold">{s.value ?? 0}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Users table */}
        <div className="bg-white dark:bg-zinc-800 rounded-2xl shadow-sm border border-border overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="font-bold text-lg">Usuarios ({stats?.totalUsers})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-zinc-700">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Usuario</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Plan</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Trial</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Prendas</th>
                  <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Outfits</th>
                  <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Cambiar plan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats?.users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{u.name || "Sin nombre"}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-[140px]">{u.userId || "—"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${planColor(u.plan)}`}>
                        {planEmoji(u.plan)} {u.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {u.plan === "trial" && u.trialEndsAt ? (
                        <span className={daysLeft(u.trialEndsAt)! <= 3 ? "text-red-500 font-semibold" : ""}>
                          {daysLeft(u.trialEndsAt)} días
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{u.clothesCount}</td>
                    <td className="px-4 py-3 text-center font-semibold">{u.outfitsCount}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {["trial","free","premium"].map(p => (
                          <button
                            key={p}
                            onClick={() => changePlan(u.userId, p)}
                            disabled={u.plan === p || changing === u.userId + p}
                            className={`px-2 py-1 rounded-full text-xs font-semibold transition-all ${
                              u.plan === p
                                ? "bg-primary text-primary-foreground cursor-default"
                                : "bg-secondary text-foreground hover:bg-primary/20"
                            }`}
                          >
                            {changing === u.userId + p ? "..." : p}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
