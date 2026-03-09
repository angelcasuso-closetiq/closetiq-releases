import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload, type UploadResult } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import { UploadCloud, ImageIcon, X, Camera, CheckCircle2, Sparkles, Wand2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useT } from "@/i18n/LanguageContext";

type FormState = {
  category: string;
  color: string;
  brand: string;
  season: string;
  style: string;
};

const DEFAULT_FORM: FormState = {
  category: "tops",
  color: "",
  brand: "",
  season: "all",
  style: "casual",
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

    if (result.category) {
      updates.category = result.category;
      detected.add("category");
    }
    if (result.color) {
      updates.color = result.color;
      detected.add("color");
    }
    if (result.style) {
      updates.style = result.style;
      detected.add("style");
    }
    if (result.season) {
      updates.season = result.season;
      detected.add("season");
    }

    if (detected.size > 0) {
      setForm((prev) => ({ ...prev, ...updates }));
      setAiDetected(detected);
      setShowAiBanner(true);
      setTimeout(() => setShowAiBanner(false), 5000);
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

    const reader = new FileReader();
    reader.onload = (evt) => setPreview(evt.target?.result as string);
    reader.readAsDataURL(file);

    try {
      const result = await uploadMutation.mutateAsync(file);
      setUploadedUrl(result.url);
      applyAIResults(result);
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
      },
      { onSuccess: () => setLocation("/") }
    );
  };

  const isUploading = uploadMutation.isPending;
  const isAnalyzing = isUploading;
  const isUploadDone = !!uploadedUrl;
  const canSubmit = isUploadDone && !createMutation.isPending;

  const CATEGORIES = [
    { value: "tops",        label: t.addClothing.categories.tops },
    { value: "bottoms",     label: t.addClothing.categories.bottoms },
    { value: "dresses",     label: t.addClothing.categories.dresses },
    { value: "outerwear",   label: t.addClothing.categories.outerwear },
    { value: "shoes",       label: t.addClothing.categories.shoes },
    { value: "accessories", label: t.addClothing.categories.accessories },
  ];

  const SEASONS = [
    { value: "all",    label: t.addClothing.seasons.all },
    { value: "spring", label: t.addClothing.seasons.spring },
    { value: "summer", label: t.addClothing.seasons.summer },
    { value: "fall",   label: t.addClothing.seasons.fall },
    { value: "winter", label: t.addClothing.seasons.winter },
  ];

  const STYLES = [
    { value: "casual",  label: t.addClothing.styles.casual },
    { value: "formal",  label: t.addClothing.styles.formal },
    { value: "sport",   label: t.addClothing.styles.sport },
    { value: "evening", label: t.addClothing.styles.evening },
    { value: "work",    label: t.addClothing.styles.work },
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
                      src={preview}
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
                              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                              className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/60 border-r-white/30"
                            />
                            <Wand2 className="w-8 h-8 text-white" />
                          </div>
                          <div className="text-center">
                            <p className="text-white font-semibold text-sm">{t.addClothing.scanning}</p>
                          </div>
                        </motion.div>
                      )}

                      {isUploadDone && (
                        <motion.div
                          key="done"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute top-3 left-3 bg-white/95 text-emerald-700 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-lg"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Photo saved
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); clearPhoto(); }}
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
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${uploadError ? "bg-destructive/10" : "bg-secondary"}`}>
                      {uploadError
                        ? <AlertCircle className="w-8 h-8 text-destructive" />
                        : <Camera className="w-8 h-8 text-muted-foreground" />
                      }
                    </div>
                    {uploadError ? (
                      <>
                        <p className="text-sm font-medium text-destructive">{uploadError}</p>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); clearPhoto(); fileInputRef.current?.click(); }}
                          className="text-sm font-medium text-primary underline"
                        >
                          {t.common.close}
                        </button>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="font-semibold text-foreground">{t.addClothing.tapToAdd}</p>
                          <p className="text-sm text-muted-foreground mt-1">{t.addClothing.aiAutoDetect}</p>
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
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
                data-testid="input-file-upload"
              />
            </div>
          </div>

          {/* ── AI Banner ── */}
          <AnimatePresence>
            {showAiBanner && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                className="overflow-hidden"
              >
                <div className="flex items-start gap-3 bg-primary/5 border border-primary/20 rounded-xl px-4 py-3">
                  <Sparkles className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">{t.addClothing.aiBanner.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{t.addClothing.aiBanner.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAiBanner(false)}
                    className="text-muted-foreground ml-auto shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Form Fields ── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">{t.addClothing.category} *</label>
                {aiDetected.has("category") && <span className="text-primary text-xs font-bold">{t.addClothing.aiLabel}</span>}
              </div>
              <Select
                name="category"
                required
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                data-testid="select-category"
                className={aiDetected.has("category") ? "border-primary/40 bg-primary/5" : ""}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </Select>
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">{t.addClothing.color}</label>
                {aiDetected.has("color") && <span className="text-primary text-xs font-bold">{t.addClothing.aiLabel}</span>}
              </div>
              <Input
                name="color"
                placeholder={t.addClothing.colorPlaceholder}
                value={form.color}
                onChange={(e) => setField("color", e.target.value)}
                data-testid="input-color"
                className={aiDetected.has("color") ? "border-primary/40 bg-primary/5" : ""}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">{t.addClothing.brand}</label>
            <Input
              name="brand"
              placeholder={t.addClothing.brandPlaceholder}
              value={form.brand}
              onChange={(e) => setField("brand", e.target.value)}
              data-testid="input-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">{t.addClothing.season}</label>
                {aiDetected.has("season") && <span className="text-primary text-xs font-bold">{t.addClothing.aiLabel}</span>}
              </div>
              <Select
                name="season"
                value={form.season}
                onChange={(e) => setField("season", e.target.value)}
                data-testid="select-season"
                className={aiDetected.has("season") ? "border-primary/40 bg-primary/5" : ""}
              >
                {SEASONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">{t.addClothing.style}</label>
                {aiDetected.has("style") && <span className="text-primary text-xs font-bold">{t.addClothing.aiLabel}</span>}
              </div>
              <Select
                name="style"
                value={form.style}
                onChange={(e) => setField("style", e.target.value)}
                data-testid="select-style"
                className={aiDetected.has("style") ? "border-primary/40 bg-primary/5" : ""}
              >
                {STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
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
