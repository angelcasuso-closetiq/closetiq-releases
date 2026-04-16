import { useState } from "react";
import { Layout } from "@/components/layout";
import { useClothes } from "@/hooks/use-clothes";
import { useCreateOutfit } from "@/hooks/use-outfits";
import { ClothingCard } from "@/components/clothing-card";
import { Button, Input, Label } from "@/components/ui-elements";
import { useLocation } from "wouter";
import { Check } from "lucide-react";
import { useT } from "@/i18n/LanguageContext";

export default function CreateOutfitPage() {
  const [, setLocation] = useLocation();
  const { data: clothes } = useClothes();
  const createMutation = useCreateOutfit();
  const { t } = useT();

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
      alert(t.createOutfit.selectAtLeastOne);
      return;
    }

    createMutation.mutate({
      name: name || t.createOutfit.defaultName,
      clothingIds: Array.from(selectedIds),
    }, {
      onSuccess: () => setLocation("/outfits")
    });
  };

  return (
    <Layout title={t.createOutfit.title}>
      <div className="flex flex-col h-full h-[calc(100vh-140px)]">

        {/* Form Header */}
        <div className="px-6 py-4 bg-background/95 backdrop-blur-md z-10 border-b border-border shadow-sm">
          <Label>{t.createOutfit.nameLabel}</Label>
          <Input
            placeholder={t.createOutfit.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mb-2"
          />
        </div>

        {/* Selection Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <p className="text-sm text-muted-foreground mb-4 font-medium">
            {t.createOutfit.selectedCount(selectedIds.size)}
          </p>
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
          {createMutation.isError && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-4 text-center space-y-2 mb-3">
              {createMutation.error instanceof Error && createMutation.error.message === "LIMIT_REACHED" ? (
                <>
                  <p className="text-sm font-semibold text-destructive">🔒 Límite alcanzado</p>
                  <p className="text-xs text-muted-foreground">Has llegado al máximo de 5 outfits del plan gratuito.</p>
                  <a href="/plans" className="inline-block bg-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-full">
                    Ver Plan Premium
                  </a>
                </>
              ) : (
                <p className="text-sm text-destructive">Error al guardar el outfit</p>
              )}
            </div>
          )}
          <Button
            className="w-full shadow-2xl"
            onClick={handleSave}
            isLoading={createMutation.isPending}
            disabled={selectedIds.size === 0}
          >
            <Check className="w-5 h-5 mr-2" />
            {t.createOutfit.saveButton}
          </Button>
        </div>

      </div>
    </Layout>
  );
}
