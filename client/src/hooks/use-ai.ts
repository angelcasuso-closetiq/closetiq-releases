import { useMutation } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

type SuggestOutfitInput = z.infer<typeof api.ai.suggestOutfit.input>;
type ShoppingAssistantInput = z.infer<typeof api.ai.shoppingAssistant.input>;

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
      return api.ai.suggestOutfit.responses[200].parse(await res.json());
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
