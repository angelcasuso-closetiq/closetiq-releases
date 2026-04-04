import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, getClerkToken, getClerkUserId } from "@/lib/queryClient";
import type { UserProfile } from "@shared/schema";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

export function useProfile() {
  return useQuery<UserProfile | null>({
    queryKey: ["/api/profile"],
    staleTime: 60000,
    placeholderData: (prev) => prev,
    queryFn: async () => {
      const res = await fetch("/api/profile", {
        credentials: "include",
        headers: authHeaders(),
      });
      return res.json();
    },
  });
}

export function useUpsertProfile() {
  return useMutation({
    mutationFn: async (data: Partial<UserProfile>) => {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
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
