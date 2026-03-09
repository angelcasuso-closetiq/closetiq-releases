import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload, type UploadResult } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import { UploadCloud, ImageIcon, X, Camera, CheckCircle2, Sparkles, Wand2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const CATEGORIES = [
  { value: "tops", label: "Tops" },
  { value: "bottoms", label: "Bottoms" },
  { value: "dresses", label: "Dresses" },
  { value: "outerwear", label: "Outerwear" },
  { value: "shoes", label: "Shoes" },
  { value: "accessories", label: "Accessories" },
];

const SEASONS = [
  { value: "all", label: "All Seasons" },
  { value: "spring", label: "Spring" },
  { value: "summer", label: "Summer" },
  { value: "fall", label: "Fall" },
  { value: "winter", label: "Winter" },
];

const STYLES = [
  { value: "casual", label: "Casual" },
  { value: "formal", label: "Formal" },
  { value: "sport", label: "Sport" },
  { value: "evening", label: "Evening" },
  { value: "work", label: "Work" },
];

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

// Fields that AI detected (shown with a sparkle badge)
type AIDetectedFields = Set<keyof FormState>;

export default function AddClothingPage() {
  const [, setLocation] = useLocation();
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
    // Mark as manually overridden (remove from AI badge)
    setAiDetected((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  };

  const applyAIResults = (result: UploadResult) => {
    const detected: AIDetectedFields = new Set();
    const updates: Partial<FormState> = {};

    const validCategories = CATEGORIES.map((c) => c.value);
    const validStyles = STYLES.map((s) => s.value);
    const validSeasons = SEASONS.map((s) => s.value);

    if (result.detectedCategory && validCategories.includes(result.detectedCategory)) {
      updates.category = result.detectedCategory;
      detected.add("category");
    }
    if (result.detectedColor && result.detectedColor.trim()) {
      updates.color = result.detectedColor;
      detected.add("color");
    }
    if (result.detectedStyle && validStyles.includes(result.detectedStyle)) {
      updates.style = result.detectedStyle;
      detected.add("style");
    }
    if (result.detectedSeason && validSeasons.includes(result.detectedSeason)) {
      updates.season = result.detectedSeason;
      detected.add("season");
    }

    if (detected.size > 0) {
      setForm((prev) => ({ ...prev, ...updates }));
      setAiDetected(detected);
      setShowAiBanner(true);
      // Auto-hide the banner after 5 seconds
      setTimeout(() => setShowAiBanner(false), 5000);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file.");
      return;
    }

    setUploadError(null);
    setUploadedUrl(null);
    setAiDetected(new Set());
    setShowAiBanner(false);

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (evt) => setPreview(evt.target?.result as string);
    reader.readAsDataURL(file);

    try {
      const result = await uploadMutation.mutateAsync(file);
      setUploadedUrl(result.url);
      applyAIResults(result);
    } catch {
      setUploadError("Upload failed. Please try again.");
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
  const isAnalyzing = isUploading; // analysis happens during upload
  const isUploadDone = !!uploadedUrl;
  const canSubmit = isUploadDone && !createMutation.isPending;

  return (
    <Layout title="Add Item">
      <div className="px-6 py-4 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5 pb-8">

          {/* ── Photo Upload ── */}
          <div className="space-y-2">
            <Label>Photo *</Label>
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

                    {/* Overlay states */}
                    <AnimatePresence>
                      {isAnalyzing && (
                        <motion.div
                          key="analyzing"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center gap-4"
                        >
                          {/* Animated scanning lines */}
                          <div className="relative w-20 h-20 flex items-center justify-center">
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                              className="absolute inset-0 rounded-full border-2 border-transparent border-t-white/60 border-r-white/30"
                            />
                            <Wand2 className="w-8 h-8 text-white" />
                          </div>
                          <div className="text-center">
                            <p className="text-white font-semibold text-sm">AI analyzing photo...</p>
                            <p className="text-white/60 text-xs mt-1">Detecting clothing type, color & style</p>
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

                    {/* Clear button */}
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
                          Try again
                        </button>
                      </>
                    ) : (
                      <>
                        <div>
                          <p className="font-semibold text-foreground">Tap to add a photo</p>
                          <p className="text-sm text-muted-foreground mt-1">AI will auto-detect the details</p>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/70 px-3 py-1.5 rounded-full">
                          <Sparkles className="w-3.5 h-3.5 text-primary" />
                          <span>Powered by AI vision</span>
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
                    <p className="text-sm font-semibold text-foreground">AI auto-filled the details</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Fields marked with <span className="text-primary font-medium">✦</span> were detected automatically. You can edit them freely.
                    </p>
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
                <label className="block text-sm font-medium text-foreground">Category *</label>
                {aiDetected.has("category") && <span className="text-primary text-xs font-bold">✦ AI</span>}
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
                <label className="block text-sm font-medium text-foreground">Color</label>
                {aiDetected.has("color") && <span className="text-primary text-xs font-bold">✦ AI</span>}
              </div>
              <Input
                name="color"
                placeholder="e.g. Navy Blue"
                value={form.color}
                onChange={(e) => setField("color", e.target.value)}
                data-testid="input-color"
                className={aiDetected.has("color") ? "border-primary/40 bg-primary/5" : ""}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Brand</label>
            <Input
              name="brand"
              placeholder="e.g. Zara, H&M, Vintage"
              value={form.brand}
              onChange={(e) => setField("brand", e.target.value)}
              data-testid="input-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <label className="block text-sm font-medium text-foreground">Season</label>
                {aiDetected.has("season") && <span className="text-primary text-xs font-bold">✦ AI</span>}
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
                <label className="block text-sm font-medium text-foreground">Style</label>
                {aiDetected.has("style") && <span className="text-primary text-xs font-bold">✦ AI</span>}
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
            {!preview && (
              <p className="text-center text-sm text-muted-foreground mb-4">
                Add a photo to continue
              </p>
            )}
            <Button
              type="submit"
              className="w-full"
              isLoading={createMutation.isPending}
              disabled={!canSubmit}
              data-testid="button-save-item"
            >
              {isAnalyzing ? "AI is analyzing photo..." : "Save to Wardrobe"}
            </Button>

            {createMutation.isError && (
              <p className="text-center text-sm text-destructive mt-3">
                {createMutation.error instanceof Error
                  ? createMutation.error.message
                  : "Failed to save. Please try again."}
              </p>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
