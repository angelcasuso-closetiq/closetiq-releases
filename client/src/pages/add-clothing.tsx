import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import { UploadCloud, ImageIcon, X, Camera, CheckCircle2 } from "lucide-react";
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

export default function AddClothingPage() {
  const [, setLocation] = useLocation();
  const createMutation = useCreateClothing();
  const uploadMutation = useImageUpload();

  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file.");
      return;
    }

    setUploadError(null);
    setUploadedUrl(null);

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (evt) => setPreview(evt.target?.result as string);
    reader.readAsDataURL(file);

    try {
      const url = await uploadMutation.mutateAsync(file);
      setUploadedUrl(url);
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
    uploadMutation.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uploadedUrl) return;

    const formData = new FormData(e.currentTarget);

    createMutation.mutate(
      {
        imageUrl: uploadedUrl,
        category: formData.get("category") as string,
        color: (formData.get("color") as string) || null,
        brand: (formData.get("brand") as string) || null,
        season: (formData.get("season") as string) || null,
        style: (formData.get("style") as string) || null,
      },
      {
        onSuccess: () => setLocation("/"),
      }
    );
  };

  const isUploading = uploadMutation.isPending;
  const isUploadDone = !!uploadedUrl;
  const canSubmit = isUploadDone && !createMutation.isPending;

  return (
    <Layout title="Add Item">
      <div className="px-6 py-6 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Photo Upload */}
          <div className="space-y-2">
            <Label>Photo *</Label>
            <div
              onClick={() => !preview && fileInputRef.current?.click()}
              data-testid="upload-photo-area"
              className={`
                relative w-full aspect-[3/4] max-h-96 rounded-2xl border-2 border-dashed
                flex flex-col items-center justify-center transition-all duration-300
                ${preview ? "border-transparent" : "border-border cursor-pointer"}
                ${!preview && !uploadError ? "bg-secondary/30" : ""}
                ${uploadError ? "border-destructive bg-destructive/5" : ""}
              `}
            >
              <AnimatePresence mode="wait">
                {preview ? (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 rounded-2xl overflow-hidden"
                  >
                    <img
                      src={preview}
                      alt="Clothing preview"
                      className="w-full h-full object-cover"
                    />

                    {/* Upload state overlay */}
                    <AnimatePresence>
                      {isUploading && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute inset-0 bg-black/50 backdrop-blur-sm flex flex-col items-center justify-center gap-3"
                        >
                          <UploadCloud className="w-8 h-8 text-white animate-bounce" />
                          <span className="text-white font-medium text-sm">Uploading photo...</span>
                        </motion.div>
                      )}
                      {isUploadDone && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          className="absolute top-4 left-4 bg-white/90 text-green-700 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-md"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Ready
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Clear button */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); clearPhoto(); }}
                      data-testid="button-clear-photo"
                      className="absolute top-4 right-4 p-2 bg-black/60 text-white rounded-full backdrop-blur-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center gap-4 p-8 text-center"
                  >
                    <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center text-muted-foreground">
                      {uploadError ? (
                        <X className="w-8 h-8 text-destructive" />
                      ) : (
                        <Camera className="w-8 h-8" />
                      )}
                    </div>
                    {uploadError ? (
                      <p className="text-sm font-medium text-destructive">{uploadError}</p>
                    ) : (
                      <>
                        <div>
                          <p className="font-semibold text-foreground mb-1">Tap to add a photo</p>
                          <p className="text-sm text-muted-foreground">JPG, PNG, or WEBP</p>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <UploadCloud className="w-4 h-4" />
                          <span>From camera or gallery</span>
                        </div>
                      </>
                    )}
                    {uploadError && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); clearPhoto(); fileInputRef.current?.click(); }}
                        className="text-sm font-medium text-primary underline"
                      >
                        Try again
                      </button>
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

          {/* Category & Color */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="category">Category *</Label>
              <Select id="category" name="category" required data-testid="select-category">
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="color">Color</Label>
              <Input
                id="color"
                name="color"
                placeholder="e.g. Navy Blue"
                data-testid="input-color"
              />
            </div>
          </div>

          {/* Brand */}
          <div>
            <Label htmlFor="brand">Brand</Label>
            <Input
              id="brand"
              name="brand"
              placeholder="e.g. Zara, H&M, Vintage"
              data-testid="input-brand"
            />
          </div>

          {/* Season & Style */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="season">Season</Label>
              <Select id="season" name="season" defaultValue="all" data-testid="select-season">
                {SEASONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="style">Style</Label>
              <Select id="style" name="style" defaultValue="casual" data-testid="select-style">
                {STYLES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2 pb-8">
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
              {isUploading ? "Uploading photo..." : "Save to Wardrobe"}
            </Button>

            {createMutation.isError && (
              <p className="text-center text-sm text-destructive mt-3">
                {createMutation.error instanceof Error ? createMutation.error.message : "Failed to save. Please try again."}
              </p>
            )}
          </div>
        </form>
      </div>
    </Layout>
  );
}
