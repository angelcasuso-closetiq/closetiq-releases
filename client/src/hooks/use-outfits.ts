import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { getClerkToken, getClerkUserId } from "@/lib/queryClient";
import { z } from "zod";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}

export function useOutfits() {
  return useQuery({
    queryKey: [api.outfits.list.path],
    queryFn: async () => {
      const res = await fetch(api.outfits.list.path, {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch outfits");
      return await res.json();
    },
  });
}

type CreateOutfitInput = z.infer<typeof api.outfits.create.input>;

export function useCreateOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateOutfitInput) => {
      const res = await fetch(api.outfits.create.path, {
        method: api.outfits.create.method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.outfits.create.responses[400].parse(
            await res.json(),
          );
          throw new Error(error.message);
        }
        throw new Error("Failed to create outfit");
      }
      return api.outfits.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.outfits.list.path] });
    },
  });
}

export function useDeleteOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.outfits.delete.path, { id });
      const res = await fetch(url, {
        method: api.outfits.delete.method,
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok && res.status !== 404)
        throw new Error("Failed to delete outfit");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.outfits.list.path] });
    },
  });
}

export function useRenameOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) => {
      const res = await fetch(`/api/outfits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        credentials: "include",
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to rename outfit");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.outfits.list.path] });
    },
  });
}
