import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

export function useInspiration() {
  return useQuery({
    queryKey: ["/api/inspiration"],
    queryFn: async () => {
      const res = await fetch("/api/inspiration", {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch inspiration");
      return res.json();
    },
  });
}

export function useAddInspiration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, title }: { file: File; title?: string }) => {
      const formData = new FormData();
      formData.append("image", file);
      if (title) formData.append("title", title);
      const res = await fetch("/api/inspiration", {
        method: "POST",
        headers: authHeaders(),
        credentials: "include",
        body: formData,
      });
      if (!res.ok) throw new Error("Failed to add inspiration");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inspiration"] });
    },
  });
}

export function useDeleteInspiration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/inspiration/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inspiration"] });
    },
  });
}
