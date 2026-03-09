import { useState } from "react";
import { Layout } from "@/components/layout";
import { useClothes } from "@/hooks/use-clothes";
import { useCreateOutfit } from "@/hooks/use-outfits";
import { ClothingCard } from "@/components/clothing-card";
import { Button, Input, Label } from "@/components/ui-elements";
import { useLocation } from "wouter";
import { Check } from "lucide-react";

export default function CreateOutfitPage() {
  const [, setLocation] = useLocation();
  const { data: clothes } = useClothes();
  const createMutation = useCreateOutfit();
  
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [name, setName] = useState("");

  const toggleSelection = (id: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedIds(newSet);
  };

  const handleSave = () => {
    if (selectedIds.size === 0) {
      alert("Please select at least one item.");
      return;
    }
    
    createMutation.mutate({
      name: name || "My Custom Look",
      clothingIds: Array.from(selectedIds),
    }, {
      onSuccess: () => setLocation("/outfits")
    });
  };

  return (
    <Layout title="Curate Look">
      <div className="flex flex-col h-full h-[calc(100vh-140px)]">
        
        {/* Form Header */}
        <div className="px-6 py-4 bg-background/95 backdrop-blur-md z-10 border-b border-border shadow-sm">
          <Label>Name your look</Label>
          <Input 
            placeholder="e.g. Brunch with girls, Casual Friday" 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mb-2"
          />
        </div>

        {/* Selection Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <p className="text-sm text-muted-foreground mb-4 font-medium">Select pieces to combine ({selectedIds.size} selected)</p>
          <div className="grid grid-cols-2 gap-4 pb-24">
            {clothes?.map((item) => (
              <ClothingCard
                key={item.id}
                item={item}
                selectable
                selected={selectedIds.has(item.id)}
                onClick={() => toggleSelection(item.id)}
              />
            ))}
          </div>
        </div>

        {/* Fixed Action Bar */}
        <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background via-background to-transparent z-20 pb-28">
          <Button 
            className="w-full shadow-2xl" 
            onClick={handleSave}
            isLoading={createMutation.isPending}
            disabled={selectedIds.size === 0}
          >
            <Check className="w-5 h-5 mr-2" />
            Save Outfit
          </Button>
        </div>

      </div>
    </Layout>
  );
}
