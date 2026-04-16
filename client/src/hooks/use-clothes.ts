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

export function useClothes() {
  return useQuery({
    queryKey: [api.clothes.list.path],
    queryFn: async () => {
      const res = await fetch(api.clothes.list.path, {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Failed to fetch wardrobe");
      return api.clothes.list.responses[200].parse(await res.json());
    },
  });
}

type CreateClothingInput = z.infer<typeof api.clothes.create.input>;

export function useCreateClothing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateClothingInput) => {
      const res = await fetch(api.clothes.create.path, {
        method: api.clothes.create.method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error("LIMIT_REACHED");
        }
        if (res.status === 400) {
          const error = api.clothes.create.responses[400].parse(
            await res.json(),
          );
          throw new Error(error.message);
        }
        throw new Error("Failed to add clothing");
      }
      return api.clothes.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.clothes.list.path] });
    },
  });
}

export function useDeleteClothing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.clothes.delete.path, { id });
      const res = await fetch(url, {
        method: api.clothes.delete.method,
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok && res.status !== 404)
        throw new Error("Failed to delete clothing");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.clothes.list.path] });
    },
  });
}
