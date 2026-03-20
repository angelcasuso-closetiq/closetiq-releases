import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import type { UserProfile } from "@shared/schema";

export function useProfile() {
  return useQuery<UserProfile | null>({
    queryKey: ["/api/profile"],
    queryFn: async () => {
      const res = await fetch("/api/profile", {
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to fetch profile");
      return res.json();
    },
  });
}

export function useUpsertProfile() {
  return useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      const res = await fetch("/api/profile", {
        method: "POST", // 👈 IMPORTANTE
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error("SERVER ERROR:", text);
        throw new Error(text);
      }

      return res.json() as Promise<UserProfile>;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/profile"],
      });
    },
  });
}
