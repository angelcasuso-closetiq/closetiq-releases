import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload, type UploadResult } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import {
  X,
  Upload,
  Camera,
  CheckCircle2,
  Sparkles,
  Wand2,
  AlertCircle,
  Palette,
  Shirt,
  Leaf,
  Layers,
  Grid3X3,
} from "lucide-react";
import { useT } from "@/i18n/LanguageContext";

type FormState = {
  category: string;
  color: string;
  brand: string;
  season: string;
  style: string;
  pattern: string;
  quantity: string;
  fabric: string;
  category2: string;
};

const DEFAULT_FORM: FormState = {
  category: "polos",
  color: "",
  brand: "",
  season: "all",
  style: "casual",
  pattern: "solid",
  quantity: "1",
  fabric: "",
  category2: "",
};

type AIDetectedFields = Set<keyof FormState>;

export default function AddClothingPage() {
  const [, setLocation] = useLocation();
  const { t } = useT();
  const createMutation = useCreateClothing();
  const uploadMutation = useImageUpload();

  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [aiDetected, setAiDetected] = useState<AIDetectedFields>(new Set());
  const [detectedType, setDetectedType] = useState<string | null>(null);
  const [showAiBanner, setShowAiBanner] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const setField = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setAiDetected((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const applyAIResults = (result: UploadResult) => {
    const detected: AIDetectedFields = new Set();
    const updates: Partial<FormState> = {};

    if (result.detectedType) setDetectedType(result.detectedType);
    if (result.detectedCategory) {
      updates.category = result.detectedCategory;
      detected.add("category");
    }
    if (result.detectedColor) {
      updates.color = result.detectedColor;
      detected.add("color");
    }
    if (result.detectedStyle) {
      updates.style = result.detectedStyle;
      detected.add("style");
    }
    if (result.detectedSeason) {
      updates.season = result.detectedSeason;
      detected.add("season");
    }
    if (result.detectedPattern) {
      updates.pattern = result.detectedPattern;
      detected.add("pattern");
    }

    if (detected.size > 0) {
      setForm((prev) => ({ ...prev, ...updates }));
      setAiDetected(detected);
      setShowAiBanner(true);
      setTimeout(() => setShowAiBanner(false), 6000);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError(t.addClothing.imageOnly);
      return;
    }

    setUploadError(null);
    setUploadedUrl(null);
    setAiDetected(new Set());
    setShowAiBanner(false);

    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);

    try {
      const formData = new FormData();
      formData.append("image", file);
      const result = await uploadMutation.mutateAsync(formData);
      const fullUrl = result.url.startsWith("http")
        ? result.url
        : `https://style-assistant.replit.app${result.url}`;
      setUploadedUrl(fullUrl);
      applyAIResults(result);
    } catch (error) {
      setUploadError(t.addClothing.uploadError);
      setPreview(null);
    }
  };

  const clearPhoto = () => {
    setPreview(null);
    setUploadedUrl(null);
    setUploadError(null);
    setAiDetected(new Set());
    setDetectedType(null);
    setShowAiBanner(false);
    uploadMutation.reset();
    setForm(DEFAULT_FORM);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uploadedUrl) return;

    createMutation.mutate(
      {
        imageUrl: uploadedUrl,
        category: form.category,
        color: form.color || null,
        brand: form.brand || null,
        season: form.season || null,
        style: form.style || null,
        pattern: form.pattern || null,
        fabric: form.fabric || null,
        category2: form.category2 || null,
        detectedType: detectedType || null,
      },
      {
        onSuccess: () => {
          import("react-dom").then(({ flushSync }) => {
            flushSync(() => {});
            window.location.href = "/";
          });
        },
        onError: (err) => {
          console.error("Error guardando:", err);
        },
      },
    );
  };

  const isUploading = uploadMutation.isPending;
  const isUploadDone = !!uploadedUrl;
  const canSubmit = isUploadDone && !createMutation.isPending;

  const CATEGORIES = [
    { value: "polos", label: t.addClothing.categories.polos },
    { value: "blusas", label: t.addClothing.categories.blusas },
    { value: "casacas", label: t.addClothing.categories.casacas },
    { value: "abrigos", label: t.addClothing.categories.abrigos },
    { value: "pantalones", label: t.addClothing.categories.pantalones },
    { value: "shorts", label: t.addClothing.categories.shorts },
    { value: "faldas", label: t.addClothing.categories.faldas },
    { value: "vestidos", label: t.addClothing.categories.vestidos },
    { value: "deportivo", label: t.addClothing.categories.deportivo },
    { value: "lenceria", label: t.addClothing.categories.lenceria },
    { value: "zapatos", label: t.addClothing.categories.zapatos },
    { value: "accesorios", label: t.addClothing.categories.accesorios },
    { value: "playa", label: "Playa" },
    { value: "nieve", label: "Nieve" },
    { value: "pijama", label: "Pijama" },
    { value: "fiesta", label: "Fiesta" },
  ];

  const SEASONS = [
    { value: "all", label: t.addClothing.seasons.all },
    { value: "spring", label: t.addClothing.seasons.spring },
    { value: "summer", label: t.addClothing.seasons.summer },
    { value: "fall", label: t.addClothing.seasons.fall },
    { value: "winter", label: t.addClothing.seasons.winter },
  ];

  const STYLES = [
    { value: "casual", label: t.addClothing.styles.casual },
    { value: "formal", label: t.addClothing.styles.formal },
    { value: "sport", label: t.addClothing.styles.sport },
    { value: "evening", label: t.addClothing.styles.evening },
    { value: "work", label: t.addClothing.styles.work },
  ];

  const PATTERNS = [
    { value: "solid", label: t.addClothing.patterns.solid },
    { value: "stripes", label: t.addClothing.patterns.stripes },
    { value: "floral", label: t.addClothing.patterns.floral },
    { value: "denim", label: t.addClothing.patterns.denim },
    { value: "plaid", label: t.addClothing.patterns.plaid },
    { value: "checkered", label: t.addClothing.patterns.checkered },
    { value: "graphic", label: t.addClothing.patterns.graphic },
    { value: "animal", label: t.addClothing.patterns.animal },
  ];

  return (
    <Layout>
      <div className="px-6 py-4 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5 pb-8">
          {/* Photo Upload */}
          <div className="space-y-2">
            <Label>{t.addClothing.photo}</Label>
            <div
              className={`
                relative w-full aspect-[3/4] max-h-96 rounded-2xl border-2 border-dashed
                flex flex-col items-center justify-center transition-all duration-300
                ${preview ? "border-transparent" : uploadError ? "border-destructive/50 bg-destructive/5" : "border-border bg-secondary/30"}
              `}
            >
              {preview ? (
                <div className="absolute inset-0 rounded-2xl overflow-hidden">
                  <img
                    src={preview}
                    alt="Clothing preview"
                    className="w-full h-full object-cover"
                  />

                  {isUploading && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
                      <Wand2 className="w-8 h-8 text-white animate-spin" />
                      <p className="text-white font-semibold text-sm">
                        {t.addClothing.scanning}
                      </p>
                    </div>
                  )}

                  {isUploadDone && (
                    <div className="absolute top-3 left-3 right-10">
                      <span className="bg-white/95 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-lg capitalize w-fit">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {detectedType ?? t.addClothing.photoSaved}
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearPhoto();
                    }}
                    className="absolute top-3 right-3 p-2 bg-black/60 text-white rounded-full backdrop-blur-md"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 p-8 text-center">
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center ${uploadError ? "bg-destructive/10" : "bg-secondary"}`}
                  >
                    {uploadError ? (
                      <AlertCircle className="w-8 h-8 text-destructive" />
                    ) : (
                      <Camera className="w-8 h-8 text-muted-foreground" />
                    )}
                  </div>
                  {uploadError ? (
                    <>
                      <p className="text-sm font-medium text-destructive">
                        {uploadError}
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearPhoto();
                          fileInputRef.current?.click();
                        }}
                        className="text-sm font-medium text-primary underline"
                      >
                        {t.common.close}
                      </button>
                    </>
                  ) : (
                    <>
                      <div>
                        <p className="font-semibold text-foreground">
                          {t.addClothing.tapToAdd}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {t.addClothing.aiAutoDetect}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/70 px-3 py-1.5 rounded-full">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>{t.addClothing.poweredByAI}</span>
                      </div>
                      <div className="flex gap-3 mt-1">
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
                    </>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/png,image/jpeg"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {/* AI Banner */}
          {showAiBanner && (
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {t.addClothing.aiBanner.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t.addClothing.aiBanner.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAiBanner(false)}
                  className="text-muted-foreground p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {aiDetected.has("category") && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-background border border-primary/20 text-foreground px-2.5 py-1.5 rounded-full capitalize">
                    <Layers className="w-3 h-3 text-primary" />
                    {form.category}
                  </span>
                )}
                {aiDetected.has("color") && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-background border border-primary/20 text-foreground px-2.5 py-1.5 rounded-full capitalize">
                    <Palette className="w-3 h-3 text-primary" />
                    {form.color}
                  </span>
                )}
                {aiDetected.has("style") && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-background border border-primary/20 text-foreground px-2.5 py-1.5 rounded-full capitalize">
                    <Shirt className="w-3 h-3 text-primary" />
                    {form.style}
                  </span>
                )}
                {aiDetected.has("season") && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-background border border-primary/20 text-foreground px-2.5 py-1.5 rounded-full capitalize">
                    <Leaf className="w-3 h-3 text-primary" />
                    {form.season}
                  </span>
                )}
                {aiDetected.has("pattern") && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-background border border-primary/20 text-foreground px-2.5 py-1.5 rounded-full capitalize">
                    <Grid3X3 className="w-3 h-3 text-primary" />
                    {form.pattern}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Form Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">
                  {t.addClothing.category} *
                </label>
                {aiDetected.has("category") && (
                  <span className="text-primary text-xs font-bold">
                    {t.addClothing.aiLabel}
                  </span>
                )}
              </div>
              <Select
                name="category"
                required
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                className={
                  aiDetected.has("category")
                    ? "border-primary/40 bg-primary/5"
                    : ""
                }
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">
                  {t.addClothing.color}
                </label>
                {aiDetected.has("color") && (
                  <span className="text-primary text-xs font-bold">
                    {t.addClothing.aiLabel}
                  </span>
                )}
              </div>
              <Input
                name="color"
                placeholder={t.addClothing.colorPlaceholder}
                value={form.color}
                onChange={(e) => setField("color", e.target.value)}
                className={
                  aiDetected.has("color")
                    ? "border-primary/40 bg-primary/5"
                    : ""
                }
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              {t.addClothing.brand}
            </label>
            <Input
              name="brand"
              placeholder={t.addClothing.brandPlaceholder}
              value={form.brand}
              onChange={(e) => setField("brand", e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <label className="block text-sm font-medium text-foreground">
                {t.addClothing.pattern}
              </label>
              {aiDetected.has("pattern") && (
                <span className="text-primary text-xs font-bold">
                  {t.addClothing.aiLabel}
                </span>
              )}
            </div>
            <Select
              name="pattern"
              value={form.pattern}
              onChange={(e) => setField("pattern", e.target.value)}
              className={
                aiDetected.has("pattern")
                  ? "border-primary/40 bg-primary/5"
                  : ""
              }
            >
              {PATTERNS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">
                  {t.addClothing.season}
                </label>
                {aiDetected.has("season") && (
                  <span className="text-primary text-xs font-bold">
                    {t.addClothing.aiLabel}
                  </span>
                )}
              </div>
              <Select
                name="season"
                value={form.season}
                onChange={(e) => setField("season", e.target.value)}
                className={
                  aiDetected.has("season")
                    ? "border-primary/40 bg-primary/5"
                    : ""
                }
              >
                {SEASONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">
                  {t.addClothing.style}
                </label>
                {aiDetected.has("style") && (
                  <span className="text-primary text-xs font-bold">
                    {t.addClothing.aiLabel}
                  </span>
                )}
              </div>
              <Select
                name="style"
                value={form.style}
                onChange={(e) => setField("style", e.target.value)}
                className={
                  aiDetected.has("style")
                    ? "border-primary/40 bg-primary/5"
                    : ""
                }
              >
                {STYLES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Cantidad */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Cantidad</label>
            <input
              type="number"
              min="1"
              max="99"
              value={form.quantity}
              onChange={(e) => setField("quantity", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm"
            />
          </div>

          {/* Tipo de tela */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Tipo de tela</label>
            <Select
              name="fabric"
              value={form.fabric}
              onChange={(e) => setField("fabric", e.target.value)}
            >
              {["","algodon","poliester","seda","lino","lana","denim","cuero","encaje","terciopelo","modal","viscosa","lycra"].map(f => (
                <option key={f} value={f}>{f || "-- Sin especificar --"}</option>
              ))}
            </Select>
          </div>

          {/* Categoría 2 */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Categoría 2 (opcional)</label>
            <Select
              name="category2"
              value={form.category2}
              onChange={(e) => setField("category2", e.target.value)}
            >
              {["","polos","blusas","casacas","abrigos","pantalones","shorts","faldas","vestidos","deportivo","lenceria","zapatos","accesorios","playa","nieve","pijama","fiesta"].map(cat => (
                <option key={cat} value={cat}>{cat || "-- Sin segunda categoría --"}</option>
              ))}
            </Select>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <Button
              type="submit"
              className="w-full"
              isLoading={createMutation.isPending}
              disabled={!canSubmit}
            >
              {isUploading ? t.addClothing.scanning : t.addClothing.saveButton}
            </Button>
            {createMutation.isError && (
              <div className="mt-3">
                {createMutation.error instanceof Error && createMutation.error.message === "LIMIT_REACHED" ? (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 text-center space-y-2">
                    <p className="text-sm font-semibold text-destructive">🔒 Límite alcanzado</p>
                    <p className="text-xs text-muted-foreground">Has llegado al máximo de 20 prendas del plan gratuito.</p>
                    <a href="/plans" className="inline-block bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full mt-1">
                      Ver Plan Premium
                    </a>
                  </div>
                ) : (
                  <p className="text-center text-sm text-destructive">
                    {createMutation.error instanceof Error ? createMutation.error.message : t.addClothing.uploadError}
                  </p>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
