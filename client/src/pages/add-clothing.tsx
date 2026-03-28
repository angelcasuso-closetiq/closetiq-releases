import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload, type UploadResult } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import {
  X,
  Camera,
  CheckCircle2,
  Sparkles,
  Wand2,
  AlertCircle,
  Tag,
  Palette,
  Shirt,
  Leaf,
  Layers,
  Grid3X3,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";

type FormState = {
  category: string;
  color: string;
  brand: string;
  season: string;
  style: string;
  pattern: string;
};

const DEFAULT_FORM: FormState = {
  category: "tops",
  color: "",
  brand: "",
  season: "all",
  style: "casual",
  pattern: "solid",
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
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [detectedType, setDetectedType] = useState<string | null>(null);
  const [showAiBanner, setShowAiBanner] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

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

    if (result.detectedType) {
      setDetectedType(result.detectedType);
    }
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
      const result = await uploadMutation.mutateAsync(file);

      const fullUrl = result.url.startsWith("http")
        ? result.url
        : `https://style-assistant.replit.app${result.url}`;

      setUploadedUrl(fullUrl);

      // 🔥 LLAMADA REAL A IA
      const aiResult = await fetch("/api/ai/detect", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageUrl: fullUrl }),
      }).then((res) => res.json());

      applyAIResults(aiResult);
    } catch {
      setUploadError(t.addClothing.uploadError);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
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
      },
      { onSuccess: () => setLocation("/") },
    );
  };

  const isUploading = uploadMutation.isPending;
  const isAnalyzing = isUploading;
  const isUploadDone = !!uploadedUrl;
  const canSubmit = isUploadDone && !createMutation.isPending;

  const CATEGORIES = [
    { value: "tops", label: t.addClothing.categories.tops },
    { value: "bottoms", label: t.addClothing.categories.bottoms },
    { value: "dresses", label: t.addClothing.categories.dresses },
    { value: "outerwear", label: t.addClothing.categories.outerwear },
    { value: "shoes", label: t.addClothing.categories.shoes },
    { value: "accessories", label: t.addClothing.categories.accessories },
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
    <Layout title={t.addClothing.title}>
      <div className="px-6 py-4 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5 pb-8">
          {/* ── Photo Upload ── */}
          <div className="space-y-2">
            <Label>{t.addClothing.photo}</Label>
            <div
              onClick={() => !preview && fileInputRef.current?.click()}
              data-testid="upload-photo-area"
              className={`
                relative w-full aspect-[3/4] max-h-96 rounded-2xl border-2 border-dashed
                flex flex-col items-center justify-center transition-all duration-300
                ${preview ? "border-transparent" : uploadError ? "border-destructive/50 bg-destructive/5" : "border-border bg-secondary/30 cursor-pointer"}
              `}
            >
              <AnimatePresence mode="wait">
                {preview ? (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute inset-0 rounded-2xl overflow-hidden"
                  >
                    <img
                      src={preview || ""}
                      alt="Clothing preview"
                      className="w-full h-full object-cover"
                    />

                    <AnimatePresence>
                      {isAnalyzing && (
                        <motion.div
                          key="analyzing"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4"
                        >
                          <div className="relative w-20 h-20 flex items-center justify-center">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{
                                duration: 2,
                                repeat: Infinity,
                                ease: "linear",
                              }}
                              className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/60 border-r-white/30"
                            />
                            <Wand2 className="w-8 h-8 text-white" />
                          </div>
                          <div className="text-center">
                            <p className="text-white font-semibold text-sm">
                              {t.addClothing.scanning}
                            </p>
                          </div>
                        </motion.div>
                      )}

                      {isUploadDone && (
                        <motion.div
                          key="done"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute top-3 left-3 right-10 flex flex-col gap-1.5"
                        >
                          <span className="self-start bg-white/95 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-lg capitalize">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            {detectedType ?? t.addClothing.photoSaved}
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearPhoto();
                      }}
                      data-testid="button-clear-photo"
                      className="absolute top-3 right-3 p-2 bg-black/60 text-white rounded-full backdrop-blur-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-3 p-8 text-center"
                  >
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
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                className="hidden"
                data-testid="input-file-upload"
              />
            </div>
          </div>

          {/* ── AI Detection Results Banner ── */}
          <AnimatePresence>
            {showAiBanner && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                className="overflow-hidden"
              >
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
                      className="text-muted-foreground shrink-0 p-0.5"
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
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Form Fields ── */}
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
                data-testid="select-category"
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
                data-testid="input-color"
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
              data-testid="input-brand"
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
              data-testid="select-pattern"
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
                data-testid="select-season"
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
                data-testid="select-style"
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

          {/* ── Submit ── */}
          <div className="pt-2">
            <Button
              type="submit"
              className="w-full"
              isLoading={createMutation.isPending}
              disabled={!canSubmit}
              data-testid="button-save-item"
            >
              {isAnalyzing ? t.addClothing.scanning : t.addClothing.saveButton}
            </Button>

            {createMutation.isError && (
              <p className="text-center text-sm text-destructive mt-3">
                {createMutation.error instanceof Error
                  ? createMutation.error.message
                  : t.addClothing.uploadError}
              </p>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
