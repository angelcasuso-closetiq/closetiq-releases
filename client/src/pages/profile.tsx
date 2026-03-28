import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { useProfile, useUpsertProfile } from "@/hooks/use-profile";
import { Button, Input, Label } from "@/components/ui-elements";
import { Check, Sparkles, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";

// ── Color palette ──────────────────────────────────────────────────────────────
const PALETTE = [
  { name: "black", hex: "#1a1a1a" },
  { name: "white", hex: "#f4f4f4" },
  { name: "grey", hex: "#8a8a8a" },
  { name: "beige", hex: "#d9c9a8" },
  { name: "navy", hex: "#1b2a4a" },
  { name: "red", hex: "#d03030" },
  { name: "blush", hex: "#f4a7b9" },
  { name: "green", hex: "#3d9b5e" },
  { name: "camel", hex: "#c19a6b" },
  { name: "olive", hex: "#6b7c4a" },
  { name: "blue", hex: "#3b7bc8" },
  { name: "yellow", hex: "#f5c842" },
];

// ── Style options ─────────────────────────────────────────────────────────────
const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

function InitialsAvatar({ name }: { name: string }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div className="w-20 h-20 rounded-full bg-primary/15 border-2 border-primary/30 flex items-center justify-center mx-auto">
      {initials ? (
        <span className="text-2xl font-bold text-primary">{initials}</span>
      ) : (
        <User className="w-9 h-9 text-primary/60" />
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { t } = useT();
  const { data: profile, isLoading } = useProfile();
  const upsertMutation = useUpsertProfile();

  const [name, setName] = useState("");
  const [preferredStyle, setPreferredStyle] = useState("");
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [topSize, setTopSize] = useState("");
  const [bottomSize, setBottomSize] = useState("");
  const [dressSize, setDressSize] = useState("");
  const [shoeSize, setShoeSize] = useState("");
  const [showSaved, setShowSaved] = useState(false);
  const toggleColor = (colorName: string) => {
    setSelectedColors((prev) =>
      prev.includes(colorName)
        ? prev.filter((c) => c !== colorName)
        : [...prev, colorName],
    );
  };

  // Populate form once profile loads - VERSIÓN BLINDADA
  useEffect(() => {
    if (!profile) return;

    // Imagen
    if (profile.profileImageUrl) {
      setImageUrl(profile.profileImageUrl ?? null);
    }

    // Datos
    setName(profile.name ?? "");
    setPreferredStyle(profile.preferredStyle ?? "");

    setSelectedColors(
      typeof profile.favoriteColors === "string"
        ? profile.favoriteColors.split(",").filter(Boolean)
        : [],
    );

    setTopSize(profile.topSize ?? "");
    setBottomSize(profile.bottomSize ?? "");
    setDressSize(profile.dressSize ?? "");
    setShoeSize(profile.shoeSize ?? "");
  }, [profile]);

  const handleSave = async () => {
    try {
      await upsertMutation.mutateAsync({
        name: name || undefined,
        preferredStyle: preferredStyle || undefined,
        favoriteColors:
          selectedColors.length > 0 ? selectedColors.join(",") : undefined,
        topSize: topSize || undefined,
        bottomSize: bottomSize || undefined,
        dressSize: dressSize || undefined,
        shoeSize: shoeSize || undefined,
        profileImageUrl: imageUrl ? imageUrl : undefined, // 🔥 MUY IMPORTANTE
      });

      setShowSaved(true);
      setTimeout(() => setShowSaved(false), 2500);
    } catch (err: any) {
      console.error("SAVE ERROR:", err);
      alert("Error guardando: " + (err.message || "revisa consola"));
    }
  };
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setImageUrl(data.url);
      await upsertMutation.mutateAsync({
        name,
        preferredStyle,
        favoriteColors: selectedColors.join(","),
        topSize,
        bottomSize,
        dressSize,
        shoeSize,
        profileImageUrl: data.url, // ✅ CORRECTO
      });
    } catch (err) {
      console.error("Error subiendo imagen:", err);
    }
  };

  const styleOptions: {
    value: string;
    emoji: string;
    label: string;
    desc: string;
  }[] = [
    {
      value: "casual",
      emoji: "👟",
      label: t.profile.styles.casual,
      desc: t.profile.styleDescs.casual,
    },
    {
      value: "elegant",
      emoji: "✨",
      label: t.profile.styles.elegant,
      desc: t.profile.styleDescs.elegant,
    },
    {
      value: "sporty",
      emoji: "🏃",
      label: t.profile.styles.sporty,
      desc: t.profile.styleDescs.sporty,
    },
    {
      value: "minimal",
      emoji: "◻️",
      label: t.profile.styles.minimal,
      desc: t.profile.styleDescs.minimal,
    },
    {
      value: "casual_sophisticated",
      emoji: "🧥",
      label: "Casual Sophisticated",
      desc: "Relaxed yet refined pieces",
    },
  ];
  const isSaving = upsertMutation.isPending;
  if (!profile) {
    return (
      <Layout title={t.profile.title}>
        <div className="p-6 text-center text-sm text-muted-foreground">
          Loading profile...
        </div>
      </Layout>
    );
  }
  return (
    <Layout title={t.profile.title}>
      {isSaving && (
        <div className="text-center text-sm text-muted-foreground">
          Guardando cambios...
        </div>
      )}

      <div className="px-6 py-6 pb-36 space-y-7">
        {/* Loading */}
        {isLoading && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Loading profile...
          </div>
        )}
        {/* Avatar + AI badge */}
        <div className="flex flex-col items-center gap-3 pt-2">
          <div className="flex flex-col items-center gap-2">
            {imageUrl || profile?.profileImageUrl ? (
              <img
                src={(imageUrl || profile?.profileImageUrl) ?? undefined}
                className="w-20 h-20 rounded-full object-cover"
              />
            ) : (
              <InitialsAvatar name={name} />
            )}

            {/* BOTÓN GALERÍA */}
            <input
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImageUpload}
              id="gallery"
              className="hidden"
            />

            <label
              htmlFor="gallery"
              className="bg-gray-200 px-3 py-2 rounded cursor-pointer text-xs"
            >
              🖼️ Galería
            </label>

            {/* BOTÓN CÁMARA */}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              id="camera"
              className="hidden"
            />

            <label
              htmlFor="camera"
              className="bg-blue-500 text-white px-3 py-2 rounded cursor-pointer text-xs ml-2"
            >
              📸 Cámara
            </label>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 bg-primary/8 border border-primary/20 rounded-full text-primary font-medium">
            <Sparkles className="w-3 h-3" />
            {t.profile.aiNote}
          </div>
        </div>

        {/* Name */}
        <div className="space-y-2">
          <Label>{t.profile.name}</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.profile.namePlaceholder}
            data-testid="input-profile-name"
          />
        </div>
        {/* Preferred Style */}
        <div className="space-y-3">
          <Label>{t.profile.style}</Label>
          <div className="grid grid-cols-2 gap-2.5">
            {styleOptions.map((s) => {
              const active = preferredStyle === s.value;
              return (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setPreferredStyle(active ? "" : s.value)}
                  data-testid={`style-${s.value}`}
                  className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 text-left transition-all duration-200 ${
                    active
                      ? "border-primary bg-primary/8 shadow-sm"
                      : "border-border bg-card"
                  }`}
                >
                  <span className="text-2xl leading-none mt-0.5">
                    {s.emoji}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold leading-tight ${active ? "text-primary" : "text-foreground"}`}
                    >
                      {s.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                      {s.desc}
                    </p>
                  </div>
                  {active && (
                    <div className="ml-auto shrink-0 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-primary-foreground" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        {/* Favorite Colors */}
        <div className="space-y-3">
          <Label>
            {t.profile.colors}
            {selectedColors.length > 0 && (
              <span className="ml-2 text-xs text-muted-foreground font-normal">
                ({selectedColors.length} {t.profile.selected})
              </span>
            )}
          </Label>
          <div className="flex flex-wrap gap-3">
            {PALETTE.map((color) => {
              const active = selectedColors.includes(color.name);
              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => toggleColor(color.name)}
                  data-testid={`color-${color.name}`}
                  title={color.name}
                  className={`relative w-10 h-10 rounded-full border-[3px] transition-all duration-200 ${
                    active
                      ? "border-primary scale-110 shadow-md"
                      : "border-border"
                  }`}
                  style={{ backgroundColor: color.hex }}
                >
                  {active && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <Check
                        className="w-4 h-4 drop-shadow-md"
                        style={{
                          color: ["white", "beige", "yellow", "blush"].includes(
                            color.name,
                          )
                            ? "#333"
                            : "#fff",
                        }}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {selectedColors.length > 0 && (
            <p className="text-xs text-muted-foreground capitalize">
              {selectedColors.join(" · ")}
            </p>
          )}
        </div>
        {/* Clothing Sizes */}
        <div className="space-y-4">
          <Label>Top Size</Label>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setTopSize(topSize === s ? "" : s)}
                className={`w-14 h-11 rounded-xl border-2 text-sm font-semibold ${
                  topSize === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <Label>Bottom Size</Label>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setBottomSize(bottomSize === s ? "" : s)}
                className={`w-14 h-11 rounded-xl border-2 text-sm font-semibold ${
                  bottomSize === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <Label>Dress Size</Label>
          <div className="flex flex-wrap gap-2">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDressSize(dressSize === s ? "" : s)}
                className={`w-14 h-11 rounded-xl border-2 text-sm font-semibold ${
                  dressSize === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <Label>Shoe Size</Label>
          <Input
            value={shoeSize}
            onChange={(e) => setShoeSize(e.target.value)}
            placeholder="36, 37, 38..."
          />
        </div>
        {/* Save */}
        <div className="pt-2">
          <Button
            type="button"
            className="w-full"
            onClick={handleSave}
            isLoading={upsertMutation.isPending}
            disabled={upsertMutation.isPending}
            data-testid="button-save-profile"
          >
            {upsertMutation.isPending ? t.profile.saving : t.profile.saveButton}
          </Button>

          <AnimatePresence>
            {showSaved && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mt-3 flex items-center justify-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium"
                data-testid="text-profile-saved"
              >
                <Check className="w-4 h-4" />
                {t.profile.saved}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Layout>
  );
}
