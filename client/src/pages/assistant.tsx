import { useState, useRef, useCallback, useEffect } from "react";
import { Layout } from "@/components/layout";
import {
  useSuggestOutfit,
  useShoppingAssistant,
  useOutfitFromPhoto,
  useWeather,
  type OutfitSuggestion,
  type OutfitFromPhotoResult,
} from "@/hooks/use-ai";
import { useClothes } from "@/hooks/use-clothes";
import { useCreateOutfit } from "@/hooks/use-outfits";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import {
  Sparkles, ShoppingBag, Wand2, ArrowRight,
  RefreshCw, BookMarked, Check, Camera, Upload,
  Shirt, Tag, Palette, X, MapPin, Thermometer,
  History, Droplets,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Clothing } from "@shared/schema";

// ── Occasion chips ──────────────────────────────────────────────────────────
const OCCASIONS = [
  { value: "any",     label: "Any" },
  { value: "casual",  label: "Casual" },
  { value: "work",    label: "Work" },
  { value: "formal",  label: "Formal" },
  { value: "evening", label: "Evening" },
  { value: "sport",   label: "Sport" },
] as const;
type Occasion = typeof OCCASIONS[number]["value"];

// ── Color swatch helper ──────────────────────────────────────────────────────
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

// ── Shared outfit card ───────────────────────────────────────────────────────
function OutfitCard({
  outfit,
  clothes,
  index,
  total,
  leadPhoto,
  onSave,
  isSaving,
  isSaved,
}: {
  outfit: OutfitSuggestion;
  clothes: Clothing[];
  index: number;
  total: number;
  leadPhoto?: string;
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
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Look {index + 1} of {total}
          </span>
          <h3 className="text-lg font-bold text-foreground leading-tight mt-0.5">{outfit.name}</h3>
        </div>
        {outfit.colorHarmony.length > 0 && (
          <div className="flex gap-1.5 shrink-0 mt-1">
            {outfit.colorHarmony.slice(0, 4).map((color, i) => (
              <div
                key={i}
                title={color}
                className="w-5 h-5 rounded-full border-2 border-white shadow-sm"
                style={{ backgroundColor: colorToHex(color) }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Clothing strip — lead photo first if present */}
      <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
        {leadPhoto && (
          <div className="relative flex-shrink-0 w-24 aspect-[3/4] rounded-xl overflow-hidden bg-secondary/30 ring-2 ring-primary/40">
            <img src={leadPhoto} alt="Your item" className="w-full h-full object-cover" />
            <span className="absolute bottom-1 left-1 text-[9px] font-bold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full leading-none">
              YOURS
            </span>
          </div>
        )}
        {items.length === 0 && !leadPhoto ? (
          <div className="w-full h-36 bg-secondary/40 rounded-2xl flex items-center justify-center text-muted-foreground text-sm">
            No matching items found
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex-shrink-0 w-24 aspect-[3/4] rounded-xl overflow-hidden bg-secondary/30"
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

// ── Skeleton card ─────────────────────────────────────────────────────────────
function SkeletonCard({ index }: { index: number }) {
  return (
    <div
      key={index}
      className="bg-card border border-border/60 rounded-3xl overflow-hidden animate-pulse"
    >
      <div className="p-5 space-y-3">
        <div className="h-3 bg-secondary rounded-full w-1/4" />
        <div className="h-5 bg-secondary rounded-full w-2/3" />
      </div>
      <div className="px-4 pb-4 flex gap-2">
        {[0, 1, 2].map((j) => (
          <div key={j} className="w-24 aspect-[3/4] bg-secondary rounded-xl flex-shrink-0" />
        ))}
      </div>
      <div className="px-5 pb-5 space-y-2">
        <div className="h-3 bg-secondary rounded-full w-full" />
        <div className="h-10 bg-secondary rounded-xl mt-3" />
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
type Tab = "stylist" | "photo" | "shopping";

export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState<Tab>("stylist");

  // ── Generator tab state ──────────────────────────────────────────────────
  const [occasion, setOccasion] = useState<Occasion>("any");
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [savingIndex, setSavingIndex] = useState<number | null>(null);

  // ── Geolocation state ────────────────────────────────────────────────────
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "loading" | "granted" | "denied">("idle");

  // ── From Photo tab state ─────────────────────────────────────────────────
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoSavedIndexes, setPhotoSavedIndexes] = useState<Set<number>>(new Set());
  const [photoSavingIndex, setPhotoSavingIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: clothes = [] } = useClothes();
  const suggestMutation = useSuggestOutfit();
  const photoMutation = useOutfitFromPhoto();
  const shoppingMutation = useShoppingAssistant();
  const createOutfitMutation = useCreateOutfit();
  const { data: weather, isLoading: weatherLoading } = useWeather(
    coords?.lat ?? null,
    coords?.lon ?? null
  );

  // Request geolocation when the Generator tab is active
  useEffect(() => {
    if (activeTab !== "stylist" || geoStatus !== "idle") return;
    if (!navigator.geolocation) { setGeoStatus("denied"); return; }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGeoStatus("granted");
      },
      () => setGeoStatus("denied"),
      { timeout: 8000 }
    );
  }, [activeTab, geoStatus]);

  const outfits = suggestMutation.data?.outfits ?? [];
  const resultWeather = suggestMutation.data?.weather;

  // ── Generator tab handlers ───────────────────────────────────────────────
  const handleGenerate = () => {
    setSavedIndexes(new Set());
    suggestMutation.mutate({
      occasion: occasion === "any" ? undefined : occasion,
      lat: coords?.lat,
      lon: coords?.lon,
    });
  };

  const handleSave = async (outfit: OutfitSuggestion, index: number, setSaved: (fn: (prev: Set<number>) => Set<number>) => void, setSaving: (n: number | null) => void) => {
    setSaving(index);
    try {
      await createOutfitMutation.mutateAsync({
        name: outfit.name,
        clothingIds: outfit.clothingIds,
        imageUrl: null,
        date: null,
      });
      setSaved((prev) => new Set(prev).add(index));
    } catch (e) {
      console.error("Save failed:", e);
    } finally {
      setSaving(null);
    }
  };

  // ── From Photo tab handlers ──────────────────────────────────────────────
  const handlePhotoSelect = useCallback((file: File) => {
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoSavedIndexes(new Set());
    photoMutation.reset();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handlePhotoSelect(file);
  };

  const handleAnalyze = () => {
    if (!photoFile) return;
    setPhotoSavedIndexes(new Set());
    photoMutation.mutate(photoFile);
  };

  const handleClearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    photoMutation.reset();
    setPhotoSavedIndexes(new Set());
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const photoResult: OutfitFromPhotoResult | undefined = photoMutation.data;

  // ── Shopping tab handler ─────────────────────────────────────────────────
  const handleShoppingSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    shoppingMutation.mutate({
      category: fd.get("category") as string,
      color: (fd.get("color") as string) || undefined,
    });
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: "stylist",  label: "Generator" },
    { id: "photo",    label: "From Photo" },
    { id: "shopping", label: "Shopper" },
  ];

  return (
    <Layout title="AI Stylist">

      {/* Tabs */}
      <div className="px-6 pt-4 pb-2 sticky top-[73px] z-30 bg-background/90 backdrop-blur-xl">
        <div className="flex p-1 bg-secondary rounded-xl">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              data-testid={`tab-${t.id}`}
              className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all leading-tight ${
                activeTab === t.id
                  ? "bg-background shadow text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 py-4 pb-32 overflow-y-auto">
        <AnimatePresence mode="wait">

          {/* ── Outfit Generator ─────────────────────────────────────── */}
          {activeTab === "stylist" && (
            <motion.div
              key="stylist"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              className="space-y-5"
            >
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

              {/* AI context signals */}
              <div className="flex flex-wrap gap-2">
                {/* Weather chip */}
                {geoStatus === "loading" && (
                  <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground animate-pulse">
                    <MapPin className="w-3 h-3" /> Detecting location…
                  </span>
                )}
                {geoStatus === "granted" && weather && (
                  <span
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-700/40 rounded-full text-blue-700 dark:text-blue-300 font-medium"
                    data-testid="weather-chip"
                  >
                    <span>{weather.emoji}</span>
                    <span>{weather.condition}</span>
                    <span className="text-blue-500 dark:text-blue-400">{weather.tempC}°C</span>
                  </span>
                )}
                {geoStatus === "denied" && (
                  <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                    <MapPin className="w-3 h-3" /> No location
                  </span>
                )}
                {/* History chip */}
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                  <History className="w-3 h-3" /> Wear history used
                </span>
                {/* Color chip */}
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                  <Palette className="w-3 h-3" /> Color theory
                </span>
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={handleGenerate}
                isLoading={suggestMutation.isPending}
                data-testid="button-generate-outfits"
              >
                {suggestMutation.isPending
                  ? "AI is styling your look..."
                  : outfits.length > 0
                    ? <><RefreshCw className="w-4 h-4 mr-2" /> Regenerate Outfits</>
                    : <><Wand2 className="w-4 h-4 mr-2" /> Generate Outfits</>}
              </Button>

              {suggestMutation.isPending && (
                <div className="space-y-4">
                  {[0, 1, 2].map((i) => <SkeletonCard key={i} index={i} />)}
                </div>
              )}

              {suggestMutation.isError && (
                <div className="text-center py-8 text-destructive">
                  <p className="font-medium">Something went wrong.</p>
                  <p className="text-sm text-muted-foreground mt-1">Please try again.</p>
                </div>
              )}

              {!suggestMutation.isPending && outfits.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{outfits.length} outfit{outfits.length > 1 ? "s" : ""} for you</p>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-primary" /> AI curated
                    </span>
                  </div>

                  {/* Weather context card shown with results */}
                  {resultWeather && (
                    <div className="flex items-center gap-3 bg-blue-50/70 dark:bg-blue-900/15 border border-blue-200/50 dark:border-blue-700/30 rounded-2xl px-4 py-3" data-testid="weather-context-card">
                      <span className="text-2xl">{resultWeather.emoji}</span>
                      <div>
                        <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                          {resultWeather.condition} · {resultWeather.tempC}°C
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400">
                          AI picked weather-appropriate items for you
                        </p>
                      </div>
                    </div>
                  )}

                  {outfits.map((outfit, i) => (
                    <OutfitCard
                      key={i}
                      outfit={outfit}
                      clothes={clothes}
                      index={i}
                      total={outfits.length}
                      onSave={() => handleSave(outfit, i, setSavedIndexes, setSavingIndex)}
                      isSaving={savingIndex === i}
                      isSaved={savedIndexes.has(i)}
                    />
                  ))}
                </div>
              )}

              {!suggestMutation.isPending && outfits.length === 0 && !suggestMutation.isError && (
                <div className="py-8 px-4 bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Wand2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-bold mb-2 text-center">Your AI Stylist is ready</h2>
                  <p className="text-muted-foreground text-sm leading-relaxed text-center mb-4">
                    Pick an occasion and tap Generate. The AI will consider:
                  </p>
                  <div className="space-y-2">
                    {[
                      { icon: "🌤️", label: "Today's weather & temperature" },
                      { icon: "🎨", label: "Color harmony & compatibility" },
                      { icon: "👗", label: "Category balance (top + bottom + shoes)" },
                      { icon: "📅", label: "Your wear history — no repeats" },
                    ].map(({ icon, label }) => (
                      <div key={label} className="flex items-center gap-3 bg-background/60 rounded-xl px-3 py-2.5">
                        <span className="text-base">{icon}</span>
                        <span className="text-sm text-foreground">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ── From Photo ───────────────────────────────────────────── */}
          {activeTab === "photo" && (
            <motion.div
              key="photo"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              className="space-y-5"
            >
              {/* Explainer */}
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">Style an Item From a Photo</h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Upload or take a photo of any clothing item — the AI will detect what it is and suggest 3 ways to style it with your wardrobe.
                    </p>
                  </div>
                </div>
              </div>

              {/* Upload area */}
              {!photoPreview ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="upload-photo-area"
                  className="w-full aspect-[4/3] rounded-3xl border-2 border-dashed border-border bg-secondary/20 flex flex-col items-center justify-center gap-3 text-muted-foreground transition-colors active:bg-secondary/40"
                >
                  <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div className="text-center px-6">
                    <p className="font-semibold text-foreground text-sm">Tap to add a photo</p>
                    <p className="text-xs mt-1">Photo of a shirt, pants, dress, shoes…</p>
                  </div>
                </button>
              ) : (
                <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-secondary/30">
                  <img
                    src={photoPreview}
                    alt="Selected clothing"
                    className="w-full h-full object-cover"
                  />
                  {/* Clear button */}
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    data-testid="button-clear-photo"
                    className="absolute top-3 right-3 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {/* Detected item badge — show after analysis */}
                  {photoResult && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-8">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 backdrop-blur-sm text-white px-2.5 py-1 rounded-full capitalize">
                          <Shirt className="w-3 h-3" /> {photoResult.detectedItem.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 backdrop-blur-sm text-white px-2.5 py-1 rounded-full capitalize">
                          <Palette className="w-3 h-3" /> {photoResult.detectedItem.color}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
                data-testid="input-photo-file"
              />

              {/* Analyze button */}
              {photoPreview && !photoResult && (
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleAnalyze}
                  isLoading={photoMutation.isPending}
                  data-testid="button-analyze-photo"
                >
                  {photoMutation.isPending
                    ? "AI is analyzing your item..."
                    : <><Sparkles className="w-4 h-4 mr-2" /> Suggest Outfits</>}
                </Button>
              )}

              {/* Re-analyze / change photo after result */}
              {photoResult && (
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-change-photo"
                  >
                    <Camera className="w-4 h-4 mr-2" /> Change Photo
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleAnalyze}
                    isLoading={photoMutation.isPending}
                    data-testid="button-reanalyze-photo"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" /> Try Again
                  </Button>
                </div>
              )}

              {/* Loading skeleton */}
              {photoMutation.isPending && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                    <span>Detecting item and styling outfits…</span>
                  </div>
                  {[0, 1, 2].map((i) => <SkeletonCard key={i} index={i} />)}
                </div>
              )}

              {/* Error */}
              {photoMutation.isError && (
                <div className="text-center py-6 text-destructive bg-destructive/5 rounded-2xl">
                  <p className="font-medium">Could not analyze the photo.</p>
                  <p className="text-sm text-muted-foreground mt-1">Please try a clearer image.</p>
                </div>
              )}

              {/* Detected item + outfits */}
              {!photoMutation.isPending && photoResult && (
                <div className="space-y-4">
                  {/* Detected item summary */}
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">AI Detected</p>
                      <p className="font-bold text-foreground capitalize">{photoResult.detectedItem.description}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {photoResult.detectedItem.category} · {photoResult.detectedItem.color}
                      </p>
                    </div>
                  </div>

                  {photoResult.outfits.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-secondary/30 rounded-2xl">
                      <p className="font-medium">No matching wardrobe items found.</p>
                      <p className="text-sm mt-1">Add more clothes to your wardrobe first.</p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">
                          {photoResult.outfits.length} outfit{photoResult.outfits.length > 1 ? "s" : ""} suggested
                        </p>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-primary" /> AI curated
                        </span>
                      </div>
                      {photoResult.outfits.map((outfit, i) => (
                        <OutfitCard
                          key={i}
                          outfit={outfit}
                          clothes={clothes}
                          index={i}
                          total={photoResult.outfits.length}
                          leadPhoto={photoResult.photoUrl}
                          onSave={() =>
                            handleSave(outfit, i, setPhotoSavedIndexes, setPhotoSavingIndex)
                          }
                          isSaving={photoSavingIndex === i}
                          isSaved={photoSavedIndexes.has(i)}
                        />
                      ))}
                    </>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* ── Smart Shopper ────────────────────────────────────────── */}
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
