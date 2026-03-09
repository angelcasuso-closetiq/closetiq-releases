import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { useCreateClothing } from "@/hooks/use-clothes";
import { useImageUpload } from "@/hooks/use-upload";
import { useLocation } from "wouter";
import { UploadCloud, Image as ImageIcon, X } from "lucide-react";

export default function AddClothingPage() {
  const [, setLocation] = useLocation();
  const createMutation = useCreateClothing();
  const uploadMutation = useImageUpload();
  
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);

    // Upload in background
    try {
      await uploadMutation.mutateAsync(file);
    } catch (err) {
      alert("Failed to upload image. Please try again.");
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!uploadMutation.data) {
      alert("Please wait for image to finish uploading");
      return;
    }

    const formData = new FormData(e.currentTarget);
    
    createMutation.mutate({
      imageUrl: uploadMutation.data,
      category: formData.get("category") as string,
      color: formData.get("color") as string || null,
      brand: formData.get("brand") as string || null,
      season: formData.get("season") as string || null,
      style: formData.get("style") as string || null,
    }, {
      onSuccess: () => {
        setLocation("/");
      }
    });
  };

  return (
    <Layout title="Add Item">
      <div className="px-6 py-6 overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Image Upload Area */}
          <div className="space-y-2">
            <Label>Photo</Label>
            <div 
              onClick={() => !preview && fileInputRef.current?.click()}
              className={`
                relative w-full aspect-[3/4] max-h-[400px] rounded-2xl border-2 border-dashed
                flex flex-col items-center justify-center overflow-hidden transition-all duration-300
                ${preview ? 'border-transparent' : 'border-border hover:border-primary hover:bg-secondary/50 cursor-pointer'}
              `}
            >
              {preview ? (
                <>
                  <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreview(null);
                      uploadMutation.reset();
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md hover:bg-destructive transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  {uploadMutation.isPending && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                      <div className="bg-white text-black px-4 py-2 rounded-full font-medium text-sm flex items-center shadow-xl">
                        <UploadCloud className="w-4 h-4 mr-2 animate-bounce" />
                        Uploading...
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center p-6">
                  <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                  <p className="font-medium text-foreground mb-1">Tap to upload photo</p>
                  <p className="text-sm text-muted-foreground">JPG, PNG, WEBP</p>
                </div>
              )}
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="hidden" 
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Category *</Label>
              <Select name="category" required defaultValue="tops">
                <option value="tops">Tops</option>
                <option value="bottoms">Bottoms</option>
                <option value="dresses">Dresses</option>
                <option value="outerwear">Outerwear</option>
                <option value="shoes">Shoes</option>
                <option value="accessories">Accessories</option>
              </Select>
            </div>
            
            <div className="space-y-1">
              <Label>Color</Label>
              <Input name="color" placeholder="e.g. Navy Blue" />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Brand</Label>
            <Input name="brand" placeholder="e.g. Zara, Vintage" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Season</Label>
              <Select name="season" defaultValue="all">
                <option value="all">All Seasons</option>
                <option value="summer">Summer</option>
                <option value="winter">Winter</option>
                <option value="spring">Spring</option>
                <option value="fall">Fall</option>
              </Select>
            </div>
            
            <div className="space-y-1">
              <Label>Style</Label>
              <Select name="style" defaultValue="casual">
                <option value="casual">Casual</option>
                <option value="formal">Formal</option>
                <option value="sport">Sport</option>
                <option value="evening">Evening</option>
                <option value="work">Work</option>
              </Select>
            </div>
          </div>

          <div className="pt-4 pb-8">
            <Button 
              type="submit" 
              className="w-full" 
              isLoading={createMutation.isPending || uploadMutation.isPending}
              disabled={!preview}
            >
              Add to Wardrobe
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
