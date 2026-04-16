import { useQuery } from "@tanstack/react-query";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

export function usePlan() {
  return useQuery({
    queryKey: ["/api/plan"],
    queryFn: async () => {
      const res = await fetch("/api/plan", {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch plan");
      return res.json() as Promise<{
        plan: "trial" | "free" | "premium";
        isActive: boolean;
        trialEndsAt: string | null;
      }>;
    },
    staleTime: 60000,
  });
}

export function daysLeftInTrial(trialEndsAt: string | null): number {
  if (!trialEndsAt) return 0;
  const diff = new Date(trialEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
