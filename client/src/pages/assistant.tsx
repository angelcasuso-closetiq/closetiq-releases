import { useState } from "react";
import { Layout } from "@/components/layout";
import { useSuggestOutfit, useShoppingAssistant, type OutfitSuggestion } from "@/hooks/use-ai";
import { useClothes } from "@/hooks/use-clothes";
import { useCreateOutfit } from "@/hooks/use-outfits";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import {
  Sparkles, ShoppingBag, Wand2, ArrowRight,
  RefreshCw, BookMarked, Check, Loader2, ChevronLeft, ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Clothing } from "@shared/schema";

// ── Occasion chips ──────────────────────────────────────────────────────────
const OCCASIONS = [
  { value: "any",     label: "Any Occasion" },
  { value: "casual",  label: "Casual" },
  { value: "work",    label: "Work" },
  { value: "formal",  label: "Formal" },
  { value: "evening", label: "Evening" },
  { value: "sport",   label: "Sport" },
] as const;
type Occasion = typeof OCCASIONS[number]["value"];

// ── Color swatch ─────────────────────────────────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  white: "#f8f8f8", black: "#1a1a1a", navy: "#1B2A4A", blue: "#3B7BC8",
  red: "#D03030", pink: "#F06090", green: "#3D9B5E", grey: "#8A8A8A",
  gray: "#8A8A8A", beige: "#D9C9A8", brown: "#8B5E3C", yellow: "#F5C842",
  orange: "#F07020", purple: "#8B5CF6", cream: "#F5EDD6", khaki: "#BDB76B",
  gold: "#C8A855", silver: "#A8A8A8", denim: "#4A6FA5",
};
function colorToHex(name: string): string {
  const lower = name.toLowerCase().trim();
  for (const [key, val] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return val;
  }
  return "#888888";
}

// ── Single outfit card component ─────────────────────────────────────────────
function OutfitCard({
  outfit,
  clothes,
  index,
  total,
  onSave,
  isSaving,
  isSaved,
}: {
  outfit: OutfitSuggestion;
  clothes: Clothing[];
  index: number;
  total: number;
  onSave: () => void;
  isSaving: boolean;
  isSaved: boolean;
}) {
  const items = outfit.clothingIds
    .map((id) => clothes.find((c) => c.id === id))
    .filter(Boolean) as Clothing[];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-sm"
      data-testid={`outfit-card-${index}`}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Look {index + 1} of {total}
            </span>
          </div>
          <h3 className="text-lg font-bold text-foreground leading-tight">{outfit.name}</h3>
        </div>
        {/* Color harmony dots */}
        {outfit.colorHarmony.length > 0 && (
          <div className="flex gap-1.5 shrink-0 mt-1">
            {outfit.colorHarmony.slice(0, 4).map((color, i) => (
              <div
                key={i}
                title={color}
                className="w-5 h-5 rounded-full border-2 border-white shadow-sm shrink-0"
                style={{ backgroundColor: colorToHex(color) }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Clothing strip */}
      <div
        className={`px-4 pb-2 flex gap-2 ${
          items.length === 1 ? "justify-center" : ""
        }`}
      >
        {items.length === 0 ? (
          <div className="w-full h-36 bg-secondary/40 rounded-2xl flex items-center justify-center text-muted-foreground text-sm">
            No items found
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex-1 max-w-[100px] aspect-[3/4] rounded-xl overflow-hidden bg-secondary/30 shrink-0"
              data-testid={`outfit-item-${item.id}`}
            >
              <img
                src={item.imageUrl}
                alt={`${item.color} ${item.category}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          ))
        )}
      </div>

      {/* Color harmony labels */}
      {outfit.colorHarmony.length > 0 && (
        <div className="px-5 pb-3 flex flex-wrap gap-1.5">
          {outfit.colorHarmony.map((color, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-secondary rounded-full text-secondary-foreground capitalize"
            >
              <span
                className="w-2 h-2 rounded-full inline-block border border-border"
                style={{ backgroundColor: colorToHex(color) }}
              />
              {color}
            </span>
          ))}
        </div>
      )}

      {/* Reasoning */}
      <div className="px-5 pb-4">
        <p className="text-sm text-muted-foreground leading-relaxed italic">
          "{outfit.reasoning}"
        </p>
      </div>

      {/* Save button */}
      <div className="px-5 pb-5">
        <Button
          type="button"
          variant={isSaved ? "secondary" : "primary"}
          className="w-full"
          onClick={onSave}
          isLoading={isSaving}
          disabled={isSaved || items.length === 0}
          data-testid={`button-save-outfit-${index}`}
        >
          {isSaved ? (
            <><Check className="w-4 h-4 mr-2" /> Saved to Lookbook</>
          ) : (
            <><BookMarked className="w-4 h-4 mr-2" /> Save to Lookbook</>
          )}
        </Button>
      </div>
    </motion.div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState<"stylist" | "shopping">("stylist");
  const [occasion, setOccasion] = useState<Occasion>("any");
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [savingIndex, setSavingIndex] = useState<number | null>(null);

  const { data: clothes = [] } = useClothes();
  const suggestMutation = useSuggestOutfit();
  const shoppingMutation = useShoppingAssistant();
  const createOutfitMutation = useCreateOutfit();

  const outfits = suggestMutation.data?.outfits ?? [];

  const handleGenerate = () => {
    setSavedIndexes(new Set());
    suggestMutation.mutate({ occasion: occasion === "any" ? undefined : occasion });
  };

  const handleSave = async (outfit: OutfitSuggestion, index: number) => {
    if (savedIndexes.has(index)) return;
    setSavingIndex(index);
    try {
      await createOutfitMutation.mutateAsync({
        name: outfit.name,
        clothingIds: outfit.clothingIds,
        imageUrl: null,
        date: null,
      });
      setSavedIndexes((prev) => new Set(prev).add(index));
    } catch (e) {
      console.error("Save failed:", e);
    } finally {
      setSavingIndex(null);
    }
  };

  const handleShoppingSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    shoppingMutation.mutate({
      category: fd.get("category") as string,
      color: (fd.get("color") as string) || undefined,
    });
  };

  return (
    <Layout title="AI Stylist">

      {/* Tabs */}
      <div className="px-6 pt-4 pb-2 sticky top-[73px] z-30 bg-background/90 backdrop-blur-xl">
        <div className="flex p-1 bg-secondary rounded-xl">
          <button
            onClick={() => setActiveTab("stylist")}
            data-testid="tab-stylist"
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              activeTab === "stylist"
                ? "bg-background shadow text-foreground"
                : "text-muted-foreground"
            }`}
          >
            Outfit Generator
          </button>
          <button
            onClick={() => setActiveTab("shopping")}
            data-testid="tab-shopping"
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${
              activeTab === "shopping"
                ? "bg-background shadow text-foreground"
                : "text-muted-foreground"
            }`}
          >
            Smart Shopper
          </button>
        </div>
      </div>

      <div className="px-6 py-4 pb-32 overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* ── Outfit Generator tab ────────────────────────────────── */}
          {activeTab === "stylist" && (
            <motion.div
              key="stylist"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              className="space-y-5"
            >
              {/* Occasion selector */}
              <div>
                <p className="text-sm font-semibold text-foreground mb-3">Occasion</p>
                <div className="flex gap-2 flex-wrap">
                  {OCCASIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      onClick={() => setOccasion(o.value)}
                      data-testid={`occasion-${o.value}`}
                      className={`px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 ${
                        occasion === o.value
                          ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/20"
                          : "bg-background text-foreground border-border"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate button */}
              <Button
                type="button"
                className="w-full"
                onClick={handleGenerate}
                isLoading={suggestMutation.isPending}
                data-testid="button-generate-outfits"
              >
                {suggestMutation.isPending ? (
                  "AI is styling your look..."
                ) : outfits.length > 0 ? (
                  <><RefreshCw className="w-4 h-4 mr-2" /> Regenerate Outfits</>
                ) : (
                  <><Wand2 className="w-4 h-4 mr-2" /> Generate Outfits</>
                )}
              </Button>

              {/* Loading skeleton */}
              {suggestMutation.isPending && (
                <div className="space-y-4">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="bg-card border border-border/60 rounded-3xl overflow-hidden animate-pulse">
                      <div className="p-5 space-y-3">
                        <div className="h-4 bg-secondary rounded-full w-1/3" />
                        <div className="h-6 bg-secondary rounded-full w-2/3" />
                      </div>
                      <div className="px-4 pb-4 flex gap-2">
                        {[0, 1, 2].map((j) => (
                          <div key={j} className="flex-1 aspect-[3/4] max-w-[100px] bg-secondary rounded-xl" />
                        ))}
                      </div>
                      <div className="px-5 pb-5">
                        <div className="h-10 bg-secondary rounded-xl" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Error */}
              {suggestMutation.isError && (
                <div className="text-center py-8 text-destructive">
                  <p className="font-medium">Something went wrong.</p>
                  <p className="text-sm text-muted-foreground mt-1">Please try again.</p>
                </div>
              )}

              {/* Outfit cards */}
              {!suggestMutation.isPending && outfits.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">
                      {outfits.length} outfit{outfits.length > 1 ? "s" : ""} for you
                    </p>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-primary" /> AI curated
                    </span>
                  </div>
                  {outfits.map((outfit, i) => (
                    <OutfitCard
                      key={i}
                      outfit={outfit}
                      clothes={clothes}
                      index={i}
                      total={outfits.length}
                      onSave={() => handleSave(outfit, i)}
                      isSaving={savingIndex === i}
                      isSaved={savedIndexes.has(i)}
                    />
                  ))}
                </div>
              )}

              {/* Empty / first-use prompt */}
              {!suggestMutation.isPending && outfits.length === 0 && !suggestMutation.isError && (
                <div className="text-center py-10 px-4 bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Wand2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold mb-2">Your AI Stylist is ready</h2>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Pick an occasion above, then tap Generate to get up to 3 outfit combinations curated from your wardrobe, with color harmony analysis.
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {/* ── Shopping tab ─────────────────────────────────────────── */}
          {activeTab === "shopping" && (
            <motion.div
              key="shopping"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div className="bg-card shadow-sm border border-border/50 rounded-3xl p-6">
                <div className="flex items-center mb-5">
                  <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center mr-4 shrink-0">
                    <ShoppingBag className="w-6 h-6 text-accent-foreground" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Smart Shopper</h2>
                    <p className="text-sm text-muted-foreground">Avoid buying duplicates</p>
                  </div>
                </div>

                <form onSubmit={handleShoppingSubmit} className="space-y-4">
                  <div>
                    <Label>What are you thinking of buying?</Label>
                    <Select name="category" required data-testid="shopping-select-category">
                      <option value="">Select a category...</option>
                      <option value="tops">Top / Shirt</option>
                      <option value="bottoms">Pants / Skirt</option>
                      <option value="dresses">Dress</option>
                      <option value="outerwear">Jacket / Coat</option>
                      <option value="shoes">Shoes</option>
                      <option value="accessories">Accessories</option>
                    </Select>
                  </div>
                  <div>
                    <Label>What color? (Optional)</Label>
                    <Input
                      name="color"
                      placeholder="e.g. Black, Floral, White"
                      data-testid="shopping-input-color"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    isLoading={shoppingMutation.isPending}
                    data-testid="button-check-wardrobe"
                  >
                    Check My Wardrobe <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </div>

              {shoppingMutation.data && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-secondary/40 rounded-3xl p-5 border border-border"
                  data-testid="shopping-result"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center shadow-sm shrink-0 mt-0.5">
                      <Sparkles className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground mb-1">
                        {shoppingMutation.data.similarItemsCount > 0
                          ? `You already own ${shoppingMutation.data.similarItemsCount} similar item${shoppingMutation.data.similarItemsCount > 1 ? "s" : ""}`
                          : "This would be a fresh addition!"}
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {shoppingMutation.data.advice}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </Layout>
  );
}
