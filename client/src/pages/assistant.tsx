import { useState, useRef, useCallback, useEffect } from "react";
import { Layout } from "@/components/layout";
import {
  useSuggestOutfit,
  useShoppingAssistant,
  useOutfitFromPhoto,
  useWeather,
  useRateOutfit,
  useMixMatch,
  useVirtualTryOn,
  type OutfitSuggestion,
  type OutfitFromPhotoResult,
  type OutfitRating,
  type MixMatchResult,
} from "@/hooks/use-ai";
import { useClothes } from "@/hooks/use-clothes";
import { useCreateOutfit } from "@/hooks/use-outfits";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import {
  Sparkles,
  ShoppingBag,
  Wand2,
  ArrowRight,
  RefreshCw,
  BookMarked,
  Check,
  Camera,
  Upload,
  Shirt,
  Tag,
  Palette,
  X,
  MapPin,
  History,
  Star,
  Lightbulb,
  Share2,
  Download,
  Shuffle,
} from "lucide-react";
import type { Clothing } from "@shared/schema";
import { useT } from "@/i18n/LanguageContext";

// ── Color swatch helper ──────────────────────────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  white: "#f8f8f8",
  black: "#1a1a1a",
  navy: "#1B2A4A",
  blue: "#3B7BC8",
  red: "#D03030",
  pink: "#F06090",
  green: "#3D9B5E",
  grey: "#8A8A8A",
  gray: "#8A8A8A",
  beige: "#D9C9A8",
  brown: "#8B5E3C",
  yellow: "#F5C842",
  orange: "#F07020",
  purple: "#8B5CF6",
  cream: "#F5EDD6",
  khaki: "#BDB76B",
  gold: "#C8A855",
  silver: "#A8A8A8",
  denim: "#4A6FA5",
};
function colorToHex(name: string): string {
  const lower = name.toLowerCase().trim();
  for (const [key, val] of Object.entries(COLOR_MAP)) {
    if (lower.includes(key)) return val;
  }
  return "#888888";
}

type Occasion = "any" | "casual" | "work" | "formal" | "evening" | "sport" | "party";
const OCCASION_VALUES: Occasion[] = [
  "any",
  "casual",
  "work",
  "formal",
  "evening",
  "sport",
  "party",
];

// ── Category badge label for clothing items ──────────────────────────────────
const CATEGORY_LABELS: Record<string, { short: string; color: string }> = {
  tops: { short: "TOP", color: "bg-sky-500/90 text-white" },
  bottoms: { short: "BTM", color: "bg-violet-500/90 text-white" },
  dresses: { short: "DRESS", color: "bg-pink-500/90 text-white" },
  outerwear: { short: "OUTER", color: "bg-amber-500/90 text-white" },
  shoes: { short: "SHOES", color: "bg-emerald-500/90 text-white" },
  accessories: { short: "ACC", color: "bg-rose-500/90 text-white" },
};

// ── Client-side category normalizer (mirrors server logic) ────────────────────
function normalizeCat(cat: string): string {
  const c = (cat || "").toLowerCase();
  if (
    [
      "tops",
      "shirt",
      "blouse",
      "tee",
      "t-shirt",
      "sweater",
      "hoodie",
      "jumper",
      "pullover",
      "long sleeve",
      "long sleeve shirt",
      "blusa",
      "polo manga larga",
    ].some((k) => c.includes(k))
  )
    return "tops";
  if (
    ["bottoms", "pant", "jean", "trouser", "skirt", "short", "legging"].some(
      (k) => c.includes(k),
    )
  )
    return "bottoms";
  if (["dress", "gown", "frock"].some((k) => c.includes(k))) return "dresses";
  if (
    ["outerwear", "jacket", "coat", "blazer", "cardigan", "vest"].some((k) =>
      c.includes(k),
    )
  )
    return "outerwear";
  if (
    [
      "shoes",
      "shoe",
      "boot",
      "sneaker",
      "heel",
      "sandal",
      "loafer",
      "pump",
      "flat",
    ].some((k) => c.includes(k))
  )
    return "shoes";
  if (
    [
      "bag",
      "belt",
      "hat",
      "scarf",
      "jewelry",
      "watch",
      "accessory",
      "accessories",
    ].some((k) => c.includes(k))
  )
    return "accessories";
  return cat;
}

// ── Single outfit slot (image + badge) ───────────────────────────────────────
function OutfitSlot({
  item,
  className = "",
  badgeOverride,
  isYours,
  onZoom,
}: {
  item: Clothing | null;
  className?: string;
  badgeOverride?: string;
  isYours?: boolean;
  onZoom?: (url: string) => void;
}) {
  if (!item) return null;
  const cat = normalizeCat(item.category);
  const label =
    badgeOverride ?? CATEGORY_LABELS[cat]?.short ?? cat.toUpperCase();
  const badgeColor = badgeOverride
    ? "bg-primary text-primary-foreground"
    : (CATEGORY_LABELS[cat]?.color ?? "bg-muted text-muted-foreground");
  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-secondary/30 ${className}`}
    >
      <img
        src={item.imageUrl}
        alt={`${item.color ?? ""} ${item.category}`}
        className="w-full h-full object-cover cursor-pointer"
        loading="lazy"
        onClick={() => onZoom?.(item.imageUrl)}
      />
      {isYours && (
        <div className="absolute inset-0 ring-2 ring-primary ring-inset rounded-2xl pointer-events-none" />
      )}
      <span
        className={`absolute bottom-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none ${badgeColor}`}
      >
        {label}
      </span>
    </div>
  );
}

// ── Harmony type badge ────────────────────────────────────────────────────────
const HARMONY_COLORS: Record<string, string> = {
  "Neutral Base":
    "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300",
  Complementary:
    "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-300",
  Analogous: "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300",
  Monochromatic:
    "bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-300",
  "Bold Contrast":
    "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-300",
};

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
  const { t } = useT();
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const items = outfit.clothingIds
    .map((id) => clothes.find((c) => c.id === id))
    .filter(Boolean) as Clothing[];

  // Sort items into named slots for structured visual layout
  const topItem = items.find((i) => normalizeCat(i.category) === "tops");
  const dressItem = items.find((i) => normalizeCat(i.category) === "dresses");
  const bottomItem = items.find((i) => normalizeCat(i.category) === "bottoms");
  const shoesItem = items.find((i) => normalizeCat(i.category) === "shoes");
  const outerItem = items.find((i) => normalizeCat(i.category) === "outerwear");
  const primaryTop = dressItem ?? topItem ?? null;
  const isDress = !!dressItem;

  const harmonyStyle = outfit.harmonyType
    ? (HARMONY_COLORS[outfit.harmonyType] ??
      "bg-secondary text-secondary-foreground")
    : null;

  return (
    <div
      className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-sm"
      data-testid={`outfit-card-${index}`}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              {t.assistant.generator.lookOf(index + 1, total)}
            </span>
            <h3 className="text-lg font-bold text-foreground leading-tight mt-0.5 truncate">
              {outfit.name}
            </h3>
          </div>
          {outfit.colorHarmony.length > 0 && (
            <div className="flex gap-1 shrink-0 mt-1">
              {outfit.colorHarmony.slice(0, 4).map((color, i) => (
                <div
                  key={i}
                  title={color}
                  className="w-5 h-5 rounded-full border-2 border-background shadow-sm"
                  style={{ backgroundColor: colorToHex(color) }}
                />
              ))}
            </div>
          )}
        </div>
        {harmonyStyle && (
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full mt-2 ${harmonyStyle}`}
            data-testid={`harmony-badge-${index}`}
          >
            <Palette className="w-2.5 h-2.5" />
            {outfit.harmonyType}
          </span>
        )}
      </div>

      {/* ── Visual Outfit Grid ── */}
      <div className="px-4 pb-3 space-y-2">
        {items.length === 0 && !leadPhoto ? (
          <div className="w-full h-36 bg-secondary/40 rounded-2xl flex items-center justify-center text-muted-foreground text-sm">
            {t.assistant.fromPhoto.emptyWardrobe}
          </div>
        ) : (
          <>
            {/* Row 1: Top/Dress hero (full-width, tall) — or leadPhoto */}
            <div className="h-52">
              {leadPhoto ? (
                <div className="relative w-full h-full rounded-2xl overflow-hidden bg-secondary/30 ring-2 ring-primary/40">
                  <img
                    src={leadPhoto}
                    alt="Your item"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none bg-primary text-primary-foreground">
                    {t.assistant.fromPhoto.yours}
                  </span>
                </div>
              ) : primaryTop ? (
                <OutfitSlot
                  item={primaryTop}
                  className="w-full h-full"
                  onZoom={setZoomImage}
                />
              ) : (
                <div className="w-full h-full rounded-2xl bg-secondary/20 flex items-center justify-center">
                  <Shirt className="w-10 h-10 text-muted-foreground/20" />
                </div>
              )}
            </div>

            {/* Row 2: Bottom + Shoes side by side (or just shoes if dress) */}
            {!isDress ? (
              <div className="flex gap-2 h-36">
                {bottomItem ? (
                  <OutfitSlot
                    item={primaryTop}
                    className="w-full h-full"
                    onZoom={setZoomImage}
                  />
                ) : (
                  <div className="flex-1 h-full rounded-2xl bg-secondary/20 flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground/40 font-semibold">
                      BOTTOM
                    </span>
                  </div>
                )}
                {shoesItem ? (
                  <OutfitSlot
                    item={primaryTop}
                    className="w-full h-full"
                    onZoom={setZoomImage}
                  />
                ) : (
                  <div className="w-[44%] h-full rounded-2xl bg-secondary/20 flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground/40 font-semibold">
                      SHOES
                    </span>
                  </div>
                )}
              </div>
            ) : (
              /* Dress outfit: just shoes full-width */
              shoesItem && (
                <div className="h-32">
                  <OutfitSlot item={shoesItem} className="w-full h-full" />
                </div>
              )
            )}

            {/* Outerwear strip (if present) */}
            {outerItem && (
              <div className="h-28">
                <OutfitSlot item={outerItem} className="w-full h-full" />
              </div>
            )}
          </>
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
            <>
              <Check className="w-4 h-4 mr-2" />{" "}
              {t.assistant.generator.savedToLookbook}
            </>
          ) : (
            <>
              <BookMarked className="w-4 h-4 mr-2" />{" "}
              {t.assistant.generator.saveToLookbook}
            </>
          )}
        </Button>
      </div>
    </div>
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
      <div className="px-4 pb-4 space-y-2">
        <div className="h-52 bg-secondary rounded-2xl" />
        <div className="flex gap-2 h-36">
          <div className="flex-1 bg-secondary rounded-2xl" />
          <div className="w-[44%] bg-secondary rounded-2xl" />
        </div>
      </div>
      <div className="px-5 pb-5 space-y-2">
        <div className="h-3 bg-secondary rounded-full w-full" />
        <div className="h-10 bg-secondary rounded-xl mt-3" />
      </div>
    </div>
  );
}

// ── Share image generator (Canvas API) ───────────────────────────────────────
async function generateShareImage(
  previewDataUrl: string,
  score: number,
  overallVibe: string,
  scoreLabel: string,
): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Load photo
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = previewDataUrl;
  });

  // Draw photo (cover-fit into top 64%)
  const photoH = Math.round(H * 0.64);
  const scale = Math.max(W / img.naturalWidth, photoH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  ctx.drawImage(img, (W - drawW) / 2, (photoH - drawH) / 2, drawW, drawH);

  // Gradient fade into bottom panel
  const fadeGrad = ctx.createLinearGradient(0, photoH - 220, 0, photoH);
  fadeGrad.addColorStop(0, "rgba(12,12,18,0)");
  fadeGrad.addColorStop(1, "rgba(12,12,18,1)");
  ctx.fillStyle = fadeGrad;
  ctx.fillRect(0, photoH - 220, W, 220);

  // Bottom panel background
  ctx.fillStyle = "#0c0c12";
  ctx.fillRect(0, photoH, W, H - photoH);

  // Score circle
  const scoreColor =
    score >= 8 ? "#10b981" : score >= 5 ? "#f59e0b" : "#ef4444";
  const cx = W / 2;
  const cy = photoH + 130;
  const r = 108;
  // Outer glow ring
  ctx.shadowColor = scoreColor;
  ctx.shadowBlur = 32;
  ctx.strokeStyle = scoreColor;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Score number
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 98px 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(score), cx, cy - 14);

  // /10 subscript
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "500 30px Arial, sans-serif";
  ctx.fillText("/10", cx, cy + 62);

  // Score label
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 54px Arial, sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(scoreLabel, cx, photoH + 310);

  // Vibe badge pill
  const vibeText = overallVibe.toUpperCase();
  ctx.font = "600 30px Arial, sans-serif";
  const vibeW = ctx.measureText(vibeText).width + 56;
  const vibeY = photoH + 355;
  const vibeX = cx - vibeW / 2;
  const vibeH = 56;
  ctx.fillStyle = scoreColor + "28";
  ctx.strokeStyle = scoreColor + "80";
  ctx.lineWidth = 2;
  const rad = vibeH / 2;
  ctx.beginPath();
  ctx.moveTo(vibeX + rad, vibeY);
  ctx.lineTo(vibeX + vibeW - rad, vibeY);
  ctx.quadraticCurveTo(vibeX + vibeW, vibeY, vibeX + vibeW, vibeY + rad);
  ctx.lineTo(vibeX + vibeW, vibeY + vibeH - rad);
  ctx.quadraticCurveTo(
    vibeX + vibeW,
    vibeY + vibeH,
    vibeX + vibeW - rad,
    vibeY + vibeH,
  );
  ctx.lineTo(vibeX + rad, vibeY + vibeH);
  ctx.quadraticCurveTo(vibeX, vibeY + vibeH, vibeX, vibeY + vibeH - rad);
  ctx.lineTo(vibeX, vibeY + rad);
  ctx.quadraticCurveTo(vibeX, vibeY, vibeX + rad, vibeY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = scoreColor;
  ctx.textBaseline = "middle";
  ctx.fillText(vibeText, cx, vibeY + vibeH / 2 + 2);

  // Divider line
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, H - 120);
  ctx.lineTo(W - 80, H - 120);
  ctx.stroke();

  // ClosetIQ brand watermark
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.font = "500 28px Arial, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("✦ ClosetIQ", cx, H - 72);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Canvas export failed")),
      "image/png",
    );
  });
}

// ── Main page ─────────────────────────────────────────────────────────────────
type Tab =
  | "stylist"
  | "photo"
  | "shopping"
  | "rate"
  | "mixmatch"
  | "tryon"
  | "recrear";

export default function AssistantPage() {
  const { t } = useT();
  const [activeTab, setActiveTab] = useState<Tab>("stylist");

  // ── Generator tab state ──────────────────────────────────────────────────
  const [occasion, setOccasion] = useState<Occasion>("any");
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [savingIndex, setSavingIndex] = useState<number | null>(null);

  // ── Geolocation state ────────────────────────────────────────────────────
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [geoStatus, setGeoStatus] = useState<
    "idle" | "loading" | "granted" | "denied"
  >("idle");

  // ── From Photo tab state ─────────────────────────────────────────────────
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoSavedIndexes, setPhotoSavedIndexes] = useState<Set<number>>(
    new Set(),
  );
  const [photoSavingIndex, setPhotoSavingIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // ── Rate My Outfit tab state ──────────────────────────────────────────────
  const [ratePreview, setRatePreview] = useState<string | null>(null);
  const [rateFile, setRateFile] = useState<File | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareMode, setShareMode] = useState<"idle" | "shared" | "downloaded">(
    "idle",
  );
  const rateFileInputRef = useRef<HTMLInputElement>(null);
  const tryonCameraInputRef = useRef<HTMLInputElement>(null);
  const rateCameraInputRef = useRef<HTMLInputElement>(null);

  // ── Mix & Match tab state ─────────────────────────────────────────────────
  const [mmSelected, setMmSelected] = useState<number | null>(null);
  const [mmSaved, setMmSaved] = useState(false);
  const [mmSaving, setMmSaving] = useState(false);

  // ── Virtual Try-On tab state ──────────────────────────────────────────────
  const [tryonUserPreview, setTryonUserPreview] = useState<string | null>(null);
  const [tryonUserFile, setTryonUserFile] = useState<File | null>(null);
  const [tryonSelectedIds, setTryonSelectedIds] = useState<Set<number>>(
    new Set(),
  );
  const tryonFileInputRef = useRef<HTMLInputElement>(null);
  // ── Recrear Look tab state ─────────────────────────────────────────────────
  const [recrearPreview, setRecrearPreview] = useState<string | null>(null);
  const [recrearFile, setRecrearFile] = useState<File | null>(null);
  const [recrearResult, setRecrearResult] = useState<any>(null);
  const [recrearLoading, setRecrearLoading] = useState(false);
  const recrearFileInputRef = useRef<HTMLInputElement>(null);
  const recrearCameraInputRef = useRef<HTMLInputElement>(null);
  const { data: clothes = [] } = useClothes();
  const suggestMutation = useSuggestOutfit();
  const photoMutation = useOutfitFromPhoto();
  const shoppingMutation = useShoppingAssistant();
  const rateMutation = useRateOutfit();
  const mixMatchMutation = useMixMatch();
  const tryonMutation = useVirtualTryOn();
  const createOutfitMutation = useCreateOutfit();
  const { data: weather } = useWeather(
    coords?.lat ?? null,
    coords?.lon ?? null,
  );

  // Request geolocation when the Generator tab is active
  useEffect(() => {
    if (activeTab !== "stylist" || geoStatus !== "idle") return;
    if (!navigator.geolocation) {
      setGeoStatus("denied");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setGeoStatus("granted");
      },
      () => setGeoStatus("denied"),
      { timeout: 8000 },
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

  const handleSave = async (
    outfit: OutfitSuggestion,
    index: number,
    setSaved: (fn: (prev: Set<number>) => Set<number>) => void,
    setSaving: (n: number | null) => void,
  ) => {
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

  // ── Rate My Outfit handlers ──────────────────────────────────────────────
  const handleRateFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setRateFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setRatePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
      rateMutation.reset();
    },
    [rateMutation],
  );

  const handleRateClear = useCallback(() => {
    setRatePreview(null);
    setRateFile(null);
    setShareMode("idle");
    rateMutation.reset();
    if (rateFileInputRef.current) rateFileInputRef.current.value = "";
  }, [rateMutation]);

  const handleRateSubmit = useCallback(() => {
    if (!rateFile) return;
    setShareMode("idle");
    rateMutation.mutate(rateFile);
  }, [rateFile, rateMutation]);

  const handleShare = useCallback(async () => {
    if (!rateMutation.data || !ratePreview) return;
    const { score, overallVibe } = rateMutation.data;
    const label =
      score >= 9
        ? t.assistant.rate.scoreLabels.exceptional
        : score >= 8
          ? t.assistant.rate.scoreLabels.great
          : score >= 7
            ? t.assistant.rate.scoreLabels.good
            : score >= 5
              ? t.assistant.rate.scoreLabels.average
              : score >= 3
                ? t.assistant.rate.scoreLabels.needsWork
                : t.assistant.rate.scoreLabels.majorIssues;

    setIsSharing(true);
    try {
      const blob = await generateShareImage(
        ratePreview,
        score,
        overallVibe,
        label,
      );
      const file = new File([blob], "my-outfit-score.png", {
        type: "image/png",
      });

      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `My Outfit Score: ${score}/10`,
          text: `${label} — ${overallVibe} ✨ Rated by ClosetIQ`,
        });
        setShareMode("shared");
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "my-outfit-score.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setShareMode("downloaded");
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") console.error("Share failed:", err);
    } finally {
      setIsSharing(false);
    }
  }, [rateMutation.data, ratePreview, t.assistant.rate.scoreLabels]);

  const TABS: { id: Tab; label: string }[] = [
    { id: "stylist", label: t.assistant.tabs.generator },
    { id: "photo", label: t.assistant.tabs.fromPhoto },
    { id: "shopping", label: t.assistant.tabs.shopper },
    { id: "rate", label: t.assistant.tabs.rate },
    { id: "mixmatch", label: t.assistant.tabs.mixmatch },
    { id: "tryon", label: t.assistant.tabs.tryon },
    { id: "recrear", label: "✨ Recrea Look" },
  ];

  return (
    <Layout title={t.assistant.title}>
      {/* Tabs */}
      <div className="px-6 pt-4 pb-2 sticky top-[73px] z-30 bg-background/90 backdrop-blur-xl">
        <div
          className="flex gap-1 p-1 bg-secondary rounded-xl overflow-x-auto"
          style={{ scrollbarWidth: "none" }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              data-testid={`tab-${tab.id}`}
              className={`shrink-0 px-3 py-2.5 text-xs font-semibold rounded-lg transition-all leading-tight whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-background shadow text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 py-4 pb-32 overflow-y-auto">
        <div>
          {/* ── Outfit Generator ─────────────────────────────────────── */}
          {activeTab === "stylist" && (
            <div className="space-y-5">
              <div>
                <p className="text-sm font-semibold text-foreground mb-3">
                  {t.assistant.generator.occasion}
                </p>
                <div className="flex gap-2 flex-wrap">
                  {OCCASION_VALUES.map((occ) => (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => setOccasion(occ)}
                      data-testid={`occasion-${occ}`}
                      className={`px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 ${
                        occasion === occ
                          ? "bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/20"
                          : "bg-background text-foreground border-border"
                      }`}
                    >
                      {t.assistant.generator.occasions[occ]}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI context signals */}
              <div className="flex flex-wrap gap-2">
                {geoStatus === "loading" && (
                  <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground animate-pulse">
                    <MapPin className="w-3 h-3" />{" "}
                    {t.assistant.generator.chips.detectingLocation}
                  </span>
                )}
                {geoStatus === "granted" && weather && (
                  <span
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 border border-blue-200/60 dark:border-blue-700/40 rounded-full text-blue-700 dark:text-blue-300 font-medium"
                    data-testid="weather-chip"
                  >
                    <span>{weather.emoji}</span>
                    <span>{weather.condition}</span>
                    <span className="text-blue-500 dark:text-blue-400">
                      {weather.tempC}°C
                    </span>
                  </span>
                )}
                {geoStatus === "denied" && (
                  <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                    <MapPin className="w-3 h-3" />{" "}
                    {t.assistant.generator.chips.noLocation}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                  <History className="w-3 h-3" />{" "}
                  {t.assistant.generator.chips.wearHistory}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-secondary rounded-full text-muted-foreground">
                  <Palette className="w-3 h-3" />{" "}
                  {t.assistant.generator.chips.colorTheory}
                </span>
              </div>

              <Button
                type="button"
                className="w-full"
                onClick={handleGenerate}
                isLoading={suggestMutation.isPending}
                data-testid="button-generate-outfits"
              >
                {suggestMutation.isPending ? (
                  t.assistant.generator.generating
                ) : outfits.length > 0 ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.generator.regenerateButton}
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.generator.generateButton}
                  </>
                )}
              </Button>

              {suggestMutation.isPending && (
                <div className="space-y-4">
                  {[0, 1, 2].map((i) => (
                    <SkeletonCard key={i} index={i} />
                  ))}
                </div>
              )}

              {suggestMutation.isError && (
                <div className="text-center py-8 text-destructive">
                  <p className="font-medium">
                    {t.assistant.generator.error.title}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t.assistant.generator.error.subtitle}
                  </p>
                </div>
              )}

              {!suggestMutation.isPending && outfits.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">
                      {t.assistant.generator.outfitsFor(outfits.length)}
                    </p>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />{" "}
                      {t.assistant.generator.aiCurated}
                    </span>
                  </div>

                  {resultWeather && (
                    <div
                      className="flex items-center gap-3 bg-blue-50/70 dark:bg-blue-900/15 border border-blue-200/50 dark:border-blue-700/30 rounded-2xl px-4 py-3"
                      data-testid="weather-context-card"
                    >
                      <span className="text-2xl">{resultWeather.emoji}</span>
                      <div>
                        <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                          {resultWeather.condition} · {resultWeather.tempC}°C
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400">
                          {t.assistant.generator.weatherAIPicked}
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
                      onSave={() =>
                        handleSave(outfit, i, setSavedIndexes, setSavingIndex)
                      }
                      isSaving={savingIndex === i}
                      isSaved={savedIndexes.has(i)}
                    />
                  ))}
                </div>
              )}

              {!suggestMutation.isPending &&
                outfits.length === 0 &&
                !suggestMutation.isError && (
                  <div className="py-8 px-4 bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10">
                    <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wand2 className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-bold mb-2 text-center">
                      {t.assistant.generator.empty.title}
                    </h2>
                    <p className="text-muted-foreground text-sm leading-relaxed text-center mb-4">
                      {t.assistant.generator.empty.subtitle}
                    </p>
                    <div className="space-y-2">
                      {[
                        {
                          icon: "🌤️",
                          label: t.assistant.generator.empty.factors[0],
                        },
                        {
                          icon: "🎨",
                          label: t.assistant.generator.empty.factors[1],
                        },
                        {
                          icon: "👗",
                          label: t.assistant.generator.empty.factors[2],
                        },
                        {
                          icon: "📅",
                          label: t.assistant.generator.empty.factors[3],
                        },
                      ].map(({ icon, label }) => (
                        <div
                          key={label}
                          className="flex items-center gap-3 bg-background/60 rounded-xl px-3 py-2.5"
                        >
                          <span className="text-base">{icon}</span>
                          <span className="text-sm text-foreground">
                            {label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* ── From Photo ───────────────────────────────────────────── */}
          {activeTab === "photo" && (
            <div className="space-y-5">
              {/* Explainer */}
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">
                      {t.assistant.fromPhoto.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t.assistant.fromPhoto.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Upload area */}
              {!photoPreview ? (
                <div className="w-full aspect-[4/3] rounded-3xl border-2 border-dashed border-border bg-secondary/20 flex flex-col items-center justify-center gap-4 text-muted-foreground">
                  <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div className="text-center px-6">
                    <p className="font-semibold text-foreground text-sm">
                      {t.assistant.fromPhoto.tapToAdd}
                    </p>
                    <p className="text-xs mt-1">
                      {t.assistant.fromPhoto.photoHint}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 bg-secondary text-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-secondary/70"
                    >
                      <Upload className="w-4 h-4" /> Galería
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-primary/70"
                    >
                      📷 Cámara
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-secondary/30">
                  <img
                    src={photoPreview}
                    alt="Selected clothing"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleClearPhoto}
                    data-testid="button-clear-photo"
                    className="absolute top-3 right-3 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {photoResult && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-8">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 backdrop-blur-sm text-white px-2.5 py-1 rounded-full capitalize">
                          <Shirt className="w-3 h-3" />{" "}
                          {photoResult.detectedItem.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/20 backdrop-blur-sm text-white px-2.5 py-1 rounded-full capitalize">
                          <Palette className="w-3 h-3" />{" "}
                          {photoResult.detectedItem.color}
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
                className="hidden"
                onChange={handleFileChange}
                data-testid="input-photo-file"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
                data-testid="input-camera-file"
              />

              {photoPreview && !photoResult && (
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleAnalyze}
                  isLoading={photoMutation.isPending}
                  data-testid="button-analyze-photo"
                >
                  {photoMutation.isPending ? (
                    t.assistant.fromPhoto.suggesting
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />{" "}
                      {t.assistant.fromPhoto.suggestButton}
                    </>
                  )}
                </Button>
              )}

              {photoResult && (
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-change-photo"
                  >
                    <Camera className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.fromPhoto.changePhoto}
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleAnalyze}
                    isLoading={photoMutation.isPending}
                    data-testid="button-reanalyze-photo"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.fromPhoto.tryAgain}
                  </Button>
                </div>
              )}

              {photoMutation.isPending && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                    <span>{t.assistant.fromPhoto.detectingText}</span>
                  </div>
                  {[0, 1, 2].map((i) => (
                    <SkeletonCard key={i} index={i} />
                  ))}
                </div>
              )}

              {photoMutation.isError && (
                <div className="text-center py-6 text-destructive bg-destructive/5 rounded-2xl">
                  <p className="font-medium">{t.assistant.fromPhoto.error}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t.assistant.fromPhoto.errorHint}
                  </p>
                </div>
              )}

              {!photoMutation.isPending && photoResult && (
                <div className="space-y-4">
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">
                        {t.assistant.fromPhoto.aiDetected}
                      </p>
                      <p className="font-bold text-foreground capitalize">
                        {photoResult.detectedItem.description}
                      </p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {photoResult.detectedItem.category} ·{" "}
                        {photoResult.detectedItem.color}
                      </p>
                    </div>
                  </div>

                  {photoResult.outfits.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-secondary/30 rounded-2xl">
                      <p className="font-medium">
                        {t.assistant.fromPhoto.emptyWardrobe}
                      </p>
                      <p className="text-sm mt-1">
                        {t.assistant.fromPhoto.emptyWardrobeHint}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">
                          {t.assistant.fromPhoto.outfitsSuggested(
                            photoResult.outfits.length,
                          )}
                        </p>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-primary" />{" "}
                          {t.assistant.generator.aiCurated}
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
                            handleSave(
                              outfit,
                              i,
                              setPhotoSavedIndexes,
                              setPhotoSavingIndex,
                            )
                          }
                          isSaving={photoSavingIndex === i}
                          isSaved={photoSavedIndexes.has(i)}
                        />
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Smart Shopper ────────────────────────────────────────── */}
          {activeTab === "shopping" && (
            <div className="space-y-5">
              <div className="bg-card shadow-sm border border-border/50 rounded-3xl p-6">
                <div className="flex items-center mb-5">
                  <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center mr-4 shrink-0">
                    <ShoppingBag className="w-6 h-6 text-accent-foreground" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">
                      {t.assistant.shopping.title}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {t.assistant.shopping.subtitle}
                    </p>
                  </div>
                </div>
                <form onSubmit={handleShoppingSubmit} className="space-y-4">
                  <div>
                    <Label>{t.assistant.shopping.what}</Label>
                    <Select
                      name="category"
                      required
                      data-testid="shopping-select-category"
                    >
                      <option value="">
                        {t.assistant.shopping.selectCategory}
                      </option>
                      <option value="tops">
                        {t.assistant.shopping.categories.tops}
                      </option>
                      <option value="bottoms">
                        {t.assistant.shopping.categories.bottoms}
                      </option>
                      <option value="dresses">
                        {t.assistant.shopping.categories.dresses}
                      </option>
                      <option value="outerwear">
                        {t.assistant.shopping.categories.outerwear}
                      </option>
                      <option value="shoes">
                        {t.assistant.shopping.categories.shoes}
                      </option>
                      <option value="accessories">
                        {t.assistant.shopping.categories.accessories}
                      </option>
                    </Select>
                  </div>
                  <div>
                    <Label>{t.assistant.shopping.colorLabel}</Label>
                    <Input
                      name="color"
                      placeholder={t.assistant.shopping.colorPlaceholder}
                      data-testid="shopping-input-color"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    isLoading={shoppingMutation.isPending}
                    data-testid="button-check-wardrobe"
                  >
                    {t.assistant.shopping.checkButton}{" "}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </div>

              {shoppingMutation.data && (
                <div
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
                          ? t.assistant.shopping.similarItems(
                              shoppingMutation.data.similarItemsCount,
                            )
                          : t.assistant.shopping.freshAddition}
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {shoppingMutation.data.advice}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Rate My Outfit ───────────────────────────────────────── */}
          {activeTab === "rate" && (
            <div className="space-y-5">
              {/* Explainer */}
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">
                      {t.assistant.rate.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t.assistant.rate.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Upload area */}
              {!ratePreview ? (
                <div className="w-full aspect-[4/3] rounded-3xl border-2 border-dashed border-border bg-secondary/20 flex flex-col items-center justify-center gap-4 text-muted-foreground">
                  <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div className="text-center px-6">
                    <p className="font-semibold text-foreground text-sm">
                      {t.assistant.rate.tapToAdd}
                    </p>
                    <p className="text-xs mt-1">{t.assistant.rate.photoHint}</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => rateFileInputRef.current?.click()}
                      className="flex items-center gap-2 bg-secondary text-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-secondary/70"
                    >
                      <Upload className="w-4 h-4" /> Galería
                    </button>
                    <button
                      type="button"
                      onClick={() => rateCameraInputRef.current?.click()}
                      className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-primary/70"
                    >
                      📷 Cámara
                    </button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-3xl overflow-hidden aspect-[4/3] bg-secondary/30">
                  <img
                    src={ratePreview}
                    alt="Outfit to rate"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRateClear}
                    data-testid="button-clear-rate-photo"
                    className="absolute top-3 right-3 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center backdrop-blur-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {rateMutation.data && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold bg-white/20 backdrop-blur-sm text-white px-3 py-1.5 rounded-full">
                        <Star className="w-3.5 h-3.5 fill-yellow-300 text-yellow-300" />
                        {rateMutation.data.overallVibe}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <input
                ref={rateFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleRateFileChange}
                data-testid="input-rate-photo-file"
              />
              <input
                ref={rateCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleRateFileChange}
              />

              {ratePreview && !rateMutation.data && (
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleRateSubmit}
                  isLoading={rateMutation.isPending}
                  data-testid="button-rate-outfit"
                >
                  {rateMutation.isPending ? (
                    t.assistant.rate.analyzing
                  ) : (
                    <>
                      <Star className="w-4 h-4 mr-2" />{" "}
                      {t.assistant.rate.rateButton}
                    </>
                  )}
                </Button>
              )}

              {ratePreview && rateMutation.data && (
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    className="flex-1"
                    onClick={handleRateClear}
                    data-testid="button-rate-new-photo"
                  >
                    <Camera className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.rate.newPhoto}
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    onClick={handleRateSubmit}
                    isLoading={rateMutation.isPending}
                    data-testid="button-rerate-outfit"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />{" "}
                    {t.assistant.rate.rerate}
                  </Button>
                </div>
              )}

              {rateMutation.isPending && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>{t.assistant.rate.analyzingText}</span>
                </div>
              )}

              {rateMutation.isError && (
                <div className="text-center py-6 text-destructive bg-destructive/5 rounded-2xl">
                  <p className="font-medium">{t.assistant.rate.error}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {t.assistant.rate.errorHint}
                  </p>
                </div>
              )}

              {/* Rating Result Card */}
              {rateMutation.data &&
                (() => {
                  const r = rateMutation.data;
                  const scoreColor =
                    r.score >= 8
                      ? "text-emerald-500"
                      : r.score >= 5
                        ? "text-amber-500"
                        : "text-red-500";
                  const ringColor =
                    r.score >= 8
                      ? "border-emerald-400"
                      : r.score >= 5
                        ? "border-amber-400"
                        : "border-red-400";
                  const bgColor =
                    r.score >= 8
                      ? "bg-emerald-50 dark:bg-emerald-900/10"
                      : r.score >= 5
                        ? "bg-amber-50 dark:bg-amber-900/10"
                        : "bg-red-50 dark:bg-red-900/10";
                  const label =
                    r.score >= 9
                      ? t.assistant.rate.scoreLabels.exceptional
                      : r.score >= 8
                        ? t.assistant.rate.scoreLabels.great
                        : r.score >= 7
                          ? t.assistant.rate.scoreLabels.good
                          : r.score >= 5
                            ? t.assistant.rate.scoreLabels.average
                            : r.score >= 3
                              ? t.assistant.rate.scoreLabels.needsWork
                              : t.assistant.rate.scoreLabels.majorIssues;
                  return (
                    <div
                      className="bg-card border border-border/60 rounded-3xl overflow-hidden shadow-sm"
                      data-testid="rate-result-card"
                    >
                      {/* Score header */}
                      <div
                        className={`px-6 py-6 flex items-center gap-5 ${bgColor}`}
                      >
                        <div
                          className={`w-20 h-20 rounded-full border-4 ${ringColor} flex flex-col items-center justify-center shrink-0 bg-background shadow-sm`}
                        >
                          <span
                            className={`text-3xl font-black leading-none ${scoreColor}`}
                            data-testid="rate-score"
                          >
                            {r.score}
                          </span>
                          <span className="text-[10px] font-semibold text-muted-foreground leading-none mt-0.5">
                            /10
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                            {t.assistant.rate.yourScore}
                          </p>
                          <h3 className="text-xl font-black text-foreground leading-tight">
                            {label}
                          </h3>
                          <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold bg-background/80 border border-border px-2.5 py-1 rounded-full">
                            <Palette className="w-3 h-3 text-primary" />
                            {r.overallVibe}
                          </span>
                        </div>
                      </div>

                      <div className="px-5 py-5 space-y-4">
                        {/* Color Harmony */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                              <Palette className="w-3.5 h-3.5" />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                              {t.assistant.rate.colorHarmonyLabel}
                            </p>
                          </div>
                          <p
                            className="text-sm text-foreground leading-relaxed pl-8"
                            data-testid="rate-color-harmony"
                          >
                            {r.colorHarmony}
                          </p>
                        </div>

                        {/* Style Compatibility */}
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                              <Shirt className="w-3.5 h-3.5" />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                              {t.assistant.rate.styleCompatLabel}
                            </p>
                          </div>
                          <p
                            className="text-sm text-foreground leading-relaxed pl-8"
                            data-testid="rate-style-compat"
                          >
                            {r.styleCompatibility}
                          </p>
                        </div>

                        {/* Suggestions */}
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                              <Lightbulb className="w-3.5 h-3.5" />
                            </div>
                            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                              {t.assistant.rate.suggestionsLabel}
                            </p>
                          </div>
                          <div
                            className="space-y-2 pl-8"
                            data-testid="rate-suggestions"
                          >
                            {r.suggestions.map((tip, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-2.5 bg-secondary/40 rounded-xl px-3 py-2.5"
                                data-testid={`rate-suggestion-${i}`}
                              >
                                <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                <p className="text-sm text-foreground leading-relaxed">
                                  {tip}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Share button */}
                        <div className="pt-2 border-t border-border/50">
                          <Button
                            type="button"
                            className="w-full"
                            onClick={handleShare}
                            isLoading={isSharing}
                            data-testid="button-share-score"
                          >
                            {isSharing ? (
                              t.assistant.rate.sharing
                            ) : shareMode === "shared" ? (
                              <>
                                <Check className="w-4 h-4 mr-2" />{" "}
                                {t.assistant.rate.shareSuccess}
                              </>
                            ) : shareMode === "downloaded" ? (
                              <>
                                <Check className="w-4 h-4 mr-2" />{" "}
                                {t.assistant.rate.downloadSuccess}
                              </>
                            ) : (
                              <>
                                <Share2 className="w-4 h-4 mr-2" />
                                {t.assistant.rate.shareButton}
                              </>
                            )}
                          </Button>
                          {shareMode === "downloaded" && (
                            <p className="text-xs text-muted-foreground text-center mt-2">
                              {t.assistant.rate.downloadHint}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
            </div>
          )}

          {/* ── Mix & Match Tab ── */}
          {activeTab === "mixmatch" && (
            <div className="space-y-5">
              {/* Explainer */}
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Shuffle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">
                      {t.assistant.mixmatch.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t.assistant.mixmatch.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Empty wardrobe */}
              {clothes.length < 3 ? (
                <div className="text-center py-10 bg-secondary/20 rounded-3xl">
                  <Shirt className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground px-4">
                    {t.assistant.mixmatch.noWardrobe}
                  </p>
                </div>
              ) : !mixMatchMutation.data ? (
                <>
                  {/* Item picker */}
                  <div>
                    <p className="text-sm font-bold text-foreground mb-1">
                      {t.assistant.mixmatch.pickItem}
                    </p>
                    <p className="text-xs text-muted-foreground mb-3">
                      {t.assistant.mixmatch.pickHint}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {clothes.map((item) => {
                        const cat = normalizeCat(item.category);
                        const catLabel = CATEGORY_LABELS[cat];
                        const isSelected = mmSelected === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setMmSelected(item.id);
                              mixMatchMutation.reset();
                              setMmSaved(false);
                            }}
                            data-testid={`mm-item-${item.id}`}
                            className={`relative aspect-[3/4] rounded-2xl overflow-hidden bg-secondary/30 transition-all ${
                              isSelected
                                ? "ring-2 ring-primary ring-offset-2"
                                : "opacity-75 active:opacity-100"
                            }`}
                          >
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            {catLabel && (
                              <span
                                className={`absolute bottom-1 left-1 text-[8px] font-bold px-1 py-0.5 rounded-full leading-none ${catLabel.color}`}
                              >
                                {catLabel.short}
                              </span>
                            )}
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow">
                                <Check className="w-3 h-3 text-primary-foreground" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Find Matches button */}
                  {mmSelected && (
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => {
                        setMmSaved(false);
                        mixMatchMutation.mutate(mmSelected);
                      }}
                      isLoading={mixMatchMutation.isPending}
                      data-testid="button-find-matches"
                    >
                      {mixMatchMutation.isPending ? (
                        t.assistant.mixmatch.matching
                      ) : (
                        <>
                          <Shuffle className="w-4 h-4 mr-2" />
                          {t.assistant.mixmatch.matchButton}
                        </>
                      )}
                    </Button>
                  )}

                  {mixMatchMutation.isError && (
                    <p className="text-sm text-destructive text-center">
                      {t.assistant.mixmatch.error}
                    </p>
                  )}
                </>
              ) : (
                (() => {
                  const result = mixMatchMutation.data;
                  const anchorItem =
                    clothes.find((c) => c.id === result.anchorId) ?? null;
                  const matchedItems = result.matches
                    .map((m) => clothes.find((c) => c.id === m.clothingId))
                    .filter(Boolean) as Clothing[];
                  const allItems = anchorItem
                    ? [anchorItem, ...matchedItems]
                    : matchedItems;

                  const topItem =
                    allItems.find((i) => normalizeCat(i.category) === "tops") ??
                    null;
                  const dressItem =
                    allItems.find(
                      (i) => normalizeCat(i.category) === "dresses",
                    ) ?? null;
                  const bottomItem =
                    allItems.find(
                      (i) => normalizeCat(i.category) === "bottoms",
                    ) ?? null;
                  const shoesItem =
                    allItems.find(
                      (i) => normalizeCat(i.category) === "shoes",
                    ) ?? null;
                  const outerItem =
                    allItems.find(
                      (i) => normalizeCat(i.category) === "outerwear",
                    ) ?? null;
                  const primaryTop = dressItem ?? topItem;
                  const isDress = !!dressItem;

                  const handleMmSave = async () => {
                    if (allItems.length === 0) return;
                    setMmSaving(true);
                    try {
                      await createOutfitMutation.mutateAsync({
                        name: `Mix & Match: ${anchorItem?.color ?? ""} ${anchorItem?.category ?? ""}`.trim(),
                        clothingIds: allItems.map((i) => i.id),
                      });
                      setMmSaved(true);
                    } finally {
                      setMmSaving(false);
                    }
                  };

                  return (
                    <div className="space-y-4">
                      {/* Result header */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h3 className="text-base font-bold">
                          {t.assistant.mixmatch.resultTitle}
                        </h3>
                        {anchorItem && (
                          <span className="text-xs text-primary font-semibold bg-primary/10 px-2.5 py-1 rounded-full capitalize">
                            {t.assistant.mixmatch.anchor}:{" "}
                            {[anchorItem.color, anchorItem.category]
                              .filter(Boolean)
                              .join(" ")}
                          </span>
                        )}
                      </div>

                      {/* Visual outfit grid */}
                      <div className="space-y-2">
                        <div className="flex gap-2 h-48">
                          {primaryTop ? (
                            <OutfitSlot
                              item={primaryTop}
                              className="flex-1 h-full"
                              badgeOverride={
                                isDress
                                  ? CATEGORY_LABELS.dresses.short
                                  : CATEGORY_LABELS.tops.short
                              }
                              isYours={primaryTop.id === result.anchorId}
                            />
                          ) : (
                            <div className="flex-1 h-full rounded-2xl bg-secondary/20 flex items-center justify-center">
                              <Shirt className="w-8 h-8 text-muted-foreground/30" />
                            </div>
                          )}
                          {shoesItem ? (
                            <OutfitSlot
                              item={shoesItem}
                              className="w-[40%] h-full"
                              isYours={shoesItem.id === result.anchorId}
                            />
                          ) : (
                            <div className="w-[40%] h-full rounded-2xl bg-secondary/20 flex items-center justify-center">
                              <span className="text-[10px] text-muted-foreground/40 font-medium">
                                SHOES
                              </span>
                            </div>
                          )}
                        </div>
                        {!isDress && bottomItem && (
                          <div className="h-32">
                            <OutfitSlot
                              item={primaryTop}
                              className="w-full h-full"
                              onZoom={setZoomImage}
                            />
                          </div>
                        )}
                        {outerItem && (
                          <div className="h-28">
                            <OutfitSlot
                              item={primaryTop}
                              className="w-full h-full"
                              onZoom={setZoomImage}
                            />
                          </div>
                        )}
                      </div>

                      {/* Match reasons */}
                      {result.matches.length > 0 && (
                        <div className="space-y-2">
                          {result.matches.map((match) => {
                            const item = clothes.find(
                              (c) => c.id === match.clothingId,
                            );
                            if (!item) return null;
                            return (
                              <div
                                key={match.clothingId}
                                className="flex items-center gap-3 bg-secondary/30 rounded-xl p-3"
                              >
                                <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0">
                                  <img
                                    src={item.imageUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-foreground capitalize">
                                    {[item.color, item.category]
                                      .filter(Boolean)
                                      .join(" ")}
                                  </p>
                                  <p className="text-xs text-muted-foreground leading-snug">
                                    {match.reason}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* AI reasoning */}
                      {result.reasoning && (
                        <p className="text-sm text-muted-foreground italic leading-relaxed">
                          "{result.reasoning}"
                        </p>
                      )}

                      {/* Actions */}
                      <div className="space-y-2 pt-1">
                        <Button
                          type="button"
                          variant={mmSaved ? "secondary" : "primary"}
                          className="w-full"
                          onClick={handleMmSave}
                          isLoading={mmSaving}
                          disabled={mmSaved || allItems.length === 0}
                          data-testid="button-mm-save"
                        >
                          {mmSaved ? (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              {t.assistant.mixmatch.savedToLookbook}
                            </>
                          ) : (
                            <>
                              <BookMarked className="w-4 h-4 mr-2" />
                              {t.assistant.mixmatch.saveToLookbook}
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="w-full"
                          onClick={() => {
                            mixMatchMutation.reset();
                            setMmSaved(false);
                          }}
                          data-testid="button-mm-try-another"
                        >
                          <RefreshCw className="w-4 h-4 mr-2" />
                          {t.assistant.mixmatch.tryAnother}
                        </Button>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* ── Virtual Try-On Tab ── */}
          {activeTab === "tryon" && (
            <div className="space-y-5">
              {/* Explainer */}
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">
                      {t.assistant.tryon.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t.assistant.tryon.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Result view */}
              {tryonMutation.data ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold">
                      {t.assistant.tryon.resultTitle}
                    </h3>
                    {tryonMutation.data.itemCount > 0 && (
                      <span className="text-xs text-primary font-semibold bg-primary/10 px-2.5 py-1 rounded-full">
                        {t.assistant.tryon.itemsSelected(
                          tryonMutation.data.itemCount,
                        )}
                      </span>
                    )}
                  </div>

                  {/* Generated image */}
                  <div className="rounded-3xl overflow-hidden bg-secondary/20 border border-border/50 shadow-sm">
                    <img
                      src={tryonMutation.data.imageUrl}
                      alt="Virtual outfit try-on result"
                      className="w-full object-cover"
                      data-testid="tryon-result-image"
                    />
                  </div>

                  {/* Disclaimer */}
                  <p className="text-[11px] text-muted-foreground/60 italic text-center px-2">
                    {t.assistant.tryon.generationNote}
                  </p>

                  {/* Actions */}
                  <div className="space-y-2">
                    <a
                      href={tryonMutation.data.imageUrl}
                      download="virtual-outfit.png"
                      target="_blank"
                      rel="noreferrer"
                      data-testid="button-tryon-download"
                      className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold transition-opacity active:opacity-80"
                    >
                      <Download className="w-4 h-4" />
                      {t.assistant.tryon.download}
                    </a>
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      onClick={() => {
                        tryonMutation.reset();
                        setTryonSelectedIds(new Set());
                        setTryonUserPreview(null);
                        setTryonUserFile(null);
                      }}
                      data-testid="button-tryon-another"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      {t.assistant.tryon.tryAnother}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Step 1: Upload photo */}
                  <div>
                    <p className="text-sm font-bold text-foreground mb-3">
                      {t.assistant.tryon.step1}
                    </p>
                    <input
                      ref={tryonFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      data-testid="input-tryon-photo"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setTryonUserFile(file);
                        const reader = new FileReader();
                        reader.onload = (ev) =>
                          setTryonUserPreview(ev.target?.result as string);
                        reader.readAsDataURL(file);
                        tryonMutation.reset();
                      }}
                    />
                    <input
                      ref={tryonCameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setTryonUserFile(file);
                        const reader = new FileReader();
                        reader.onload = (ev) =>
                          setTryonUserPreview(ev.target?.result as string);
                        reader.readAsDataURL(file);
                        tryonMutation.reset();
                      }}
                    />
                    {tryonUserPreview ? (
                      <div className="relative rounded-2xl overflow-hidden bg-secondary/20 border border-border/50">
                        <img
                          src={tryonUserPreview}
                          alt=""
                          className="w-full max-h-48 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => tryonFileInputRef.current?.click()}
                          data-testid="button-tryon-change-photo"
                          className="absolute bottom-2 right-2 bg-background/90 backdrop-blur-sm text-foreground text-xs font-semibold px-3 py-1.5 rounded-full border border-border shadow"
                        >
                          {t.assistant.tryon.changeBtn}
                        </button>
                      </div>
                    ) : (
                      <div className="w-full flex flex-col items-center justify-center gap-3 py-10 rounded-2xl border-2 border-dashed border-border/60 bg-secondary/20">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                          <Camera className="w-6 h-6 text-primary" />
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {t.assistant.tryon.uploadBtn}
                        </span>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => tryonFileInputRef.current?.click()}
                            className="flex items-center gap-2 bg-secondary text-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-secondary/70"
                          >
                            <Upload className="w-4 h-4" /> Galería
                          </button>
                          <button
                            type="button"
                            onClick={() => tryonCameraInputRef.current?.click()}
                            className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-primary/70"
                          >
                            📷 Cámara
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Step 2: Select clothing items (multi-select) */}
                  {clothes.length === 0 ? (
                    <div className="text-center py-8 bg-secondary/20 rounded-2xl">
                      <Shirt className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        {t.assistant.tryon.noWardrobe}
                      </p>
                    </div>
                  ) : (
                    <div>
                      {/* Step 2 header */}
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-bold text-foreground">
                          {t.assistant.tryon.step2}
                        </p>
                        {tryonSelectedIds.size > 0 && (
                          <button
                            type="button"
                            onClick={() => setTryonSelectedIds(new Set())}
                            data-testid="button-tryon-clear"
                            className="text-xs text-muted-foreground underline underline-offset-2"
                          >
                            {t.assistant.tryon.clearAll}
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        {t.assistant.tryon.selectItem}
                      </p>

                      {/* Selected items strip */}
                      {tryonSelectedIds.size > 0 && (
                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                              {t.assistant.tryon.itemsSelected(
                                tryonSelectedIds.size,
                              )}
                            </span>
                          </div>
                          <div
                            className="flex gap-2 overflow-x-auto pb-1"
                            style={{ scrollbarWidth: "none" }}
                          >
                            {Array.from(tryonSelectedIds).map((id) => {
                              const item = clothes.find((c) => c.id === id);
                              if (!item) return null;
                              const cat = normalizeCat(item.category);
                              const catLabel = CATEGORY_LABELS[cat];
                              return (
                                <div key={id} className="relative shrink-0">
                                  <div className="w-14 h-16 rounded-xl overflow-hidden bg-secondary/30">
                                    <img
                                      src={item.imageUrl}
                                      alt=""
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  {catLabel && (
                                    <span
                                      className={`absolute bottom-0.5 left-0.5 text-[7px] font-bold px-1 py-0.5 rounded-full leading-none ${catLabel.color}`}
                                    >
                                      {catLabel.short}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = new Set(tryonSelectedIds);
                                      next.delete(id);
                                      setTryonSelectedIds(next);
                                    }}
                                    data-testid={`button-tryon-deselect-${id}`}
                                    className="absolute -top-1 -right-1 w-4 h-4 bg-foreground text-background rounded-full flex items-center justify-center shadow"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Clothes grid */}
                      <div className="grid grid-cols-3 gap-2">
                        {clothes.map((item) => {
                          const cat = normalizeCat(item.category);
                          const catLabel = CATEGORY_LABELS[cat];
                          const isSelected = tryonSelectedIds.has(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                const next = new Set(tryonSelectedIds);
                                if (isSelected) next.delete(item.id);
                                else next.add(item.id);
                                setTryonSelectedIds(next);
                                tryonMutation.reset();
                              }}
                              data-testid={`tryon-item-${item.id}`}
                              className={`relative aspect-[3/4] rounded-2xl overflow-hidden bg-secondary/30 transition-all ${
                                isSelected
                                  ? "ring-2 ring-primary ring-offset-2"
                                  : "opacity-70 active:opacity-100"
                              }`}
                            >
                              <img
                                src={item.imageUrl}
                                alt=""
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                              {catLabel && (
                                <span
                                  className={`absolute bottom-1 left-1 text-[8px] font-bold px-1 py-0.5 rounded-full leading-none ${catLabel.color}`}
                                >
                                  {catLabel.short}
                                </span>
                              )}
                              {isSelected && (
                                <div className="absolute top-1.5 right-1.5 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow">
                                  <Check className="w-3 h-3 text-primary-foreground" />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Generate button */}
                  {tryonUserFile && tryonSelectedIds.size > 0 && (
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() =>
                        tryonMutation.mutate({
                          userPhoto: tryonUserFile,
                          clothingIds: Array.from(tryonSelectedIds),
                        })
                      }
                      isLoading={tryonMutation.isPending}
                      data-testid="button-tryon-generate"
                    >
                      {tryonMutation.isPending ? (
                        t.assistant.tryon.generating
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 mr-2" />
                          {t.assistant.tryon.tryOnButton}
                          {tryonSelectedIds.size > 1 && (
                            <span className="ml-1.5 bg-primary-foreground/20 text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                              {tryonSelectedIds.size}
                            </span>
                          )}
                        </>
                      )}
                    </Button>
                  )}

                  {tryonMutation.isError && (
                    <p className="text-sm text-destructive text-center">
                      {t.assistant.tryon.error}
                    </p>
                  )}
                </>
              )}
            </div>
          )}
          {activeTab === "recrear" && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base mb-1">
                      ✨ Recrea este Look
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Sube una foto de revista o Instagram y la IA buscará
                      combinaciones similares en tu armario.
                    </p>
                  </div>
                </div>
              </div>

              <div
                className={`relative w-full aspect-[3/4] max-h-80 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
                  recrearPreview
                    ? "border-transparent pointer-events-none"
                    : "border-border bg-secondary/30"
                }`}
              >
                {recrearPreview ? (
                  <div className="absolute inset-0 rounded-2xl overflow-hidden">
                    <img
                      src={recrearPreview}
                      className="w-full h-full object-cover"
                      alt="Look a recrear"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRecrearPreview(null);
                        setRecrearFile(null);
                        setRecrearResult(null);
                        if (recrearFileInputRef.current)
                          recrearFileInputRef.current.value = "";
                      }}
                      className="absolute top-3 right-3 p-2 bg-black/60 text-white rounded-full"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 p-8 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center">
                      <Camera className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <p className="font-semibold">Sube foto del look</p>
                    <p className="text-sm text-muted-foreground">
                      De revista, Instagram o Pinterest
                    </p>
                    <div className="flex gap-3 mt-1">
                      <button
                        type="button"
                        onClick={() => recrearFileInputRef.current?.click()}
                        className="flex items-center gap-2 bg-secondary text-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-secondary/70"
                      >
                        <Upload className="w-4 h-4" /> Galería
                      </button>
                      <button
                        type="button"
                        onClick={() => recrearCameraInputRef.current?.click()}
                        className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-semibold px-4 py-2 rounded-full active:bg-primary/70"
                      >
                        📷 Cámara
                      </button>
                    </div>
                  </div>
                )}
                <input
                  ref={recrearFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setRecrearFile(file);
                    setRecrearPreview(URL.createObjectURL(file));
                    setRecrearResult(null);
                  }}
                />
                <input
                  ref={recrearCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setRecrearFile(file);
                    setRecrearPreview(URL.createObjectURL(file));
                    setRecrearResult(null);
                  }}
                />
              </div>

              {recrearPreview && !recrearResult && (
                <Button
                  type="button"
                  className="w-full"
                  isLoading={recrearLoading}
                  disabled={recrearLoading}
                  onClick={async (e) => { e.stopPropagation();
                    if (!recrearFile) return;
                    setRecrearLoading(true);
                    try {
                      const formData = new FormData();
                      formData.append("photo", recrearFile);
                      const res = await fetch("/api/ai/recreate-look", {
                        method: "POST",
                        body: formData,
                      });
                      if (!res.ok) {
                        const errData = await res.json().catch(() => ({}));
                        throw new Error(
                          errData.message || `Error ${res.status}`,
                        );
                      }
                      const data = await res.json();
                      setRecrearResult(data);
                    } catch (err: any) {
                      console.error("Recrear look error:", err);
                      alert(
                        "No se pudo analizar el look. Intenta con otra foto.",
                      );
                    } finally {
                      setRecrearLoading(false);
                    }
                  }}
                >
                  {recrearLoading ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2 animate-spin" />{" "}
                      Analizando look...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 mr-2" /> Recrear este Look
                    </>
                  )}
                </Button>
              )}

              {recrearResult && (
                <div className="space-y-4">
                  <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">
                      Look detectado
                    </p>
                    <p className="font-bold text-foreground">
                      {recrearResult.outfitDescription}
                    </p>
                    <span className="inline-flex items-center mt-1.5 text-xs font-semibold bg-background border border-border px-2.5 py-1 rounded-full capitalize">
                      {recrearResult.outfitStyle}
                    </span>
                  </div>

                  {recrearResult.matches?.length > 0 && (
                    <div className="space-y-4">
                      <p className="text-sm font-bold">
                        Combinaciones de tu armario
                      </p>
                      {recrearResult.matches.map((match: any, i: number) => (
                        <div
                          key={i}
                          className="bg-card border border-border/60 rounded-2xl overflow-hidden shadow-sm"
                        >
                          <div className="px-4 pt-4 pb-2 flex items-center justify-between">
                            <p className="font-bold text-sm">
                              Combinación {i + 1}
                            </p>
                            <span className="bg-primary/10 text-primary text-xs font-bold px-2.5 py-1 rounded-full">
                              {match.matchScore}% similar
                            </span>
                          </div>
                          <div className="px-4 pb-3">
                            <div
                              className="flex gap-2 overflow-x-auto pb-1"
                              style={{ scrollbarWidth: "none" }}
                            >
                              {match.clothingIds?.map((id: number) => {
                                const item = recrearResult.clothes?.find(
                                  (c: any) => c.id === id,
                                );
                                if (!item) return null;
                                const cat = normalizeCat(item.category);
                                const catLabel = CATEGORY_LABELS[cat];
                                return (
                                  <div
                                    key={id}
                                    className="relative shrink-0 w-20 h-24 rounded-xl overflow-hidden bg-secondary"
                                  >
                                    <img
                                      src={item.imageUrl}
                                      className="w-full h-full object-cover"
                                      alt=""
                                    />
                                    {catLabel && (
                                      <span
                                        className={`absolute bottom-1 left-1 text-[8px] font-bold px-1 py-0.5 rounded-full leading-none ${catLabel.color}`}
                                      >
                                        {catLabel.short}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                          <div className="px-4 pb-3">
                            <p className="text-sm text-muted-foreground italic">
                              "{match.reasoning}"
                            </p>
                          </div>
                          {match.missingPieces?.length > 0 && (
                            <div className="mx-4 mb-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-700/40 rounded-xl p-3">
                              <p className="text-xs font-bold text-amber-700 dark:text-amber-300 mb-1.5">
                                Te falta:
                              </p>
                              {match.missingPieces.map(
                                (piece: string, j: number) => (
                                  <div
                                    key={j}
                                    className="flex items-center gap-1.5"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                                    <p className="text-sm text-amber-700 dark:text-amber-300">
                                      {piece}
                                    </p>
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                          <div className="px-4 pb-4">
                            <Button
                              type="button"
                              variant="secondary"
                              className="w-full"
                              onClick={async (e) => { e.stopPropagation();
                                try {
                                  await createOutfitMutation.mutateAsync({
                                    name: `Look recreado: ${recrearResult.outfitStyle}`,
                                    clothingIds: match.clothingIds,
                                  });
                                  alert("¡Outfit guardado en tu lookbook!");
                                } catch {
                                  alert("Error guardando outfit");
                                }
                              }}
                            >
                              <BookMarked className="w-4 h-4 mr-2" /> Guardar en
                              Lookbook
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {recrearResult.shoppingRecommendations?.length > 0 && (
                    <div className="space-y-3">
                      <p className="font-bold text-sm flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" /> ¿Dónde comprarlo?
                      </p>
                      {recrearResult.shoppingRecommendations.map(
                        (rec: any, i: number) => (
                          <div
                            key={i}
                            className="bg-card border border-border/60 rounded-2xl p-4"
                          >
                            <p className="font-bold text-sm">{rec.item}</p>
                            <p className="text-sm text-muted-foreground mb-3">
                              {rec.description}
                            </p>
                            <div className="flex gap-2 flex-wrap">
                              {["Zara", "H&M", "Shein", "Google"].map(
                                (store) => (
                                  <a
                                    key={store}
                                    href={`https://www.google.com/search?q=${encodeURIComponent(rec.searchQuery + " " + store)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium"
                                  >
                                    {store} →
                                  </a>
                                ),
                              )}
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  )}

                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      setRecrearPreview(null);
                      setRecrearFile(null);
                      setRecrearResult(null);
                      if (recrearFileInputRef.current)
                        recrearFileInputRef.current.value = "";
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-2" /> Probar otro look
                  </Button>
                </div>
              )}
            </div>
          )}
          {zoomImage && (
            <div
              className="fixed inset-0 bg-black/90 flex items-center justify-center z-50"
              onClick={() => setZoomImage(null)}
            >
              <img
                src={zoomImage}
                className="max-h-[90%] max-w-[90%] rounded-xl"
              />
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
