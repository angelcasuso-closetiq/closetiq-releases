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
import { api } from "@shared/routes";

export type CalendarEntry = {
  id: number;
  date: string;
  outfitId: number | null;
  notes: string | null;
};

export function useCalendar() {
  return useQuery<CalendarEntry[]>({
    queryKey: [api.calendar.list.path],
    queryFn: async () => {
      const res = await fetch(api.calendar.list.path, { credentials: "include", headers: authHeaders() });
      if (!res.ok) throw new Error("Failed to load calendar");
      return res.json();
    },
  });
}

export function useLogOutfit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { date: string; outfitId: number | null; notes?: string | null }) => {
      const res = await fetch(api.calendar.upsert.path, {
        method: api.calendar.upsert.method,
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to log outfit");
      return res.json() as Promise<CalendarEntry>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.calendar.list.path] });
    },
  });
}

export function useRemoveLog() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (date: string) => {
      const res = await fetch(`/api/calendar/${encodeURIComponent(date)}`, {
        method: "DELETE",
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok && res.status !== 204) throw new Error("Failed to remove log");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.calendar.list.path] });
    },
  });
}
