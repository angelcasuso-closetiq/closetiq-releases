import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type SuggestOutfitInput = z.infer<typeof api.ai.suggestOutfit.input>;
type ShoppingAssistantInput = z.infer<typeof api.ai.shoppingAssistant.input>;

export type WeatherInfo = {
  tempC: number;
  condition: string;
  emoji: string;
};

export type OutfitSuggestion = {
  clothingIds: number[];
  name: string;
  reasoning: string;
  colorHarmony: string[];
  harmonyType?: string;
};

export type OutfitFromPhotoResult = {
  detectedItem: { category: string; color: string; description: string };
  photoUrl: string;
  outfits: OutfitSuggestion[];
};

export function useSuggestOutfit() {
  return useMutation({
    mutationFn: async (data: SuggestOutfitInput) => {
      const res = await fetch(api.ai.suggestOutfit.path, {
        method: api.ai.suggestOutfit.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to get AI suggestion");
      return res.json() as Promise<{ weather?: WeatherInfo; outfits: OutfitSuggestion[] }>;
    },
  });
}

export function useWeather(lat: number | null, lon: number | null) {
  return useQuery<WeatherInfo>({
    queryKey: [api.ai.weather.path, lat, lon],
    queryFn: async () => {
      const res = await fetch(`${api.ai.weather.path}?lat=${lat}&lon=${lon}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Could not fetch weather");
      return res.json();
    },
    enabled: lat !== null && lon !== null,
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: false,
  });
}

export function useOutfitFromPhoto() {
  return useMutation({
    mutationFn: async (file: File): Promise<OutfitFromPhotoResult> => {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch("/api/ai/outfit-from-photo", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).message || "Failed to analyze photo");
      }
      return res.json();
    },
  });
}

export function useShoppingAssistant() {
  return useMutation({
    mutationFn: async (data: ShoppingAssistantInput) => {
      const res = await fetch(api.ai.shoppingAssistant.path, {
        method: api.ai.shoppingAssistant.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to get shopping advice");
      return api.ai.shoppingAssistant.responses[200].parse(await res.json());
    },
  });
}

export type OutfitRating = {
  photoUrl: string;
  score: number;           // 1–10
  overallVibe: string;     // e.g. "Smart Casual"
  colorHarmony: string;    // 1-2 sentences
  styleCompatibility: string;
  suggestions: string[];   // 2-3 tips
};

export type MixMatchResult = {
  anchorId: number;
  matches: { clothingId: number; category: string; reason: string }[];
  reasoning: string;
};

export function useMixMatch() {
  return useMutation({
    mutationFn: async (clothingId: number): Promise<MixMatchResult> => {
      const res = await fetch("/api/ai/mix-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clothingId }),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).message || "Failed to find matches");
      }
      return res.json();
    },
  });
}

export type VirtualTryOnResult = {
  imageUrl: string;
  prompt: string;
  itemCount: number;
};

export function useVirtualTryOn() {
  return useMutation({
    mutationFn: async ({ userPhoto, clothingIds }: { userPhoto: File; clothingIds: number[] }): Promise<VirtualTryOnResult> => {
      const formData = new FormData();
      formData.append("userPhoto", userPhoto);
      formData.append("clothingIds", JSON.stringify(clothingIds));
      const res = await fetch("/api/ai/virtual-try-on", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).message || "Failed to generate try-on");
      }
      return res.json();
    },
  });
}

export function useRateOutfit() {
  return useMutation({
    mutationFn: async (file: File): Promise<OutfitRating> => {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch("/api/ai/rate-outfit", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).message || "Failed to rate outfit");
      }
      return res.json();
    },
  });
}
