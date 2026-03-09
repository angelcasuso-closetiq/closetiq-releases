import { useState } from "react";
import { Layout } from "@/components/layout";
import { useSuggestOutfit, useShoppingAssistant } from "@/hooks/use-ai";
import { useClothes } from "@/hooks/use-clothes";
import { Button, Input, Select, Label } from "@/components/ui-elements";
import { Sparkles, ShoppingBag, Wand2, ArrowRight } from "lucide-react";
import { ClothingCard } from "@/components/clothing-card";
import { motion, AnimatePresence } from "framer-motion";

export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState<"stylist" | "shopping">("stylist");
  
  const { data: clothes } = useClothes();
  const suggestMutation = useSuggestOutfit();
  const shoppingMutation = useShoppingAssistant();

  const handleSuggest = () => {
    suggestMutation.mutate({});
  };

  const handleShoppingSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    shoppingMutation.mutate({
      category: formData.get("category") as string,
      color: formData.get("color") as string || undefined,
    });
  };

  return (
    <Layout title="AI Assistant">
      
      {/* Custom Tabs */}
      <div className="px-6 pt-4 pb-2">
        <div className="flex p-1 bg-secondary rounded-xl">
          <button
            onClick={() => setActiveTab("stylist")}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${activeTab === 'stylist' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Stylist
          </button>
          <button
            onClick={() => setActiveTab("shopping")}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all ${activeTab === 'shopping' ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Shopping
          </button>
        </div>
      </div>

      <div className="px-6 py-4 overflow-y-auto pb-32">
        <AnimatePresence mode="wait">
          {activeTab === "stylist" ? (
            <motion.div
              key="stylist"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="text-center py-8 px-4 bg-gradient-to-br from-primary/5 to-transparent rounded-3xl border border-primary/10">
                <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <Wand2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-display font-bold mb-2">Don't know what to wear?</h2>
                <p className="text-muted-foreground text-sm mb-6">Let the AI analyze your wardrobe and create the perfect combination for today.</p>
                <Button onClick={handleSuggest} isLoading={suggestMutation.isPending} className="w-full">
                  Generate Outfit <Sparkles className="w-4 h-4 ml-2" />
                </Button>
              </div>

              {suggestMutation.data && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="bg-primary text-primary-foreground p-5 rounded-2xl relative">
                    <h3 className="font-bold mb-2">Why this works:</h3>
                    <p className="text-sm leading-relaxed opacity-90">{suggestMutation.data.reasoning}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {suggestMutation.data.clothingIds.map(id => {
                      const item = clothes?.find(c => c.id === id);
                      if (!item) return null;
                      return <ClothingCard key={item.id} item={item} />;
                    })}
                  </div>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="shopping"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-card shadow-lg border border-border/50 rounded-3xl p-6">
                <div className="flex items-center mb-6">
                  <div className="w-12 h-12 bg-accent text-accent-foreground rounded-full flex items-center justify-center mr-4">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold font-display">Smart Shopper</h2>
                    <p className="text-sm text-muted-foreground">Avoid duplicate purchases</p>
                  </div>
                </div>

                <form onSubmit={handleShoppingSubmit} className="space-y-4">
                  <div>
                    <Label>What are you thinking of buying?</Label>
                    <Select name="category" required>
                      <option value="">Select category...</option>
                      <option value="tops">Top / Shirt</option>
                      <option value="bottoms">Pants / Skirt</option>
                      <option value="dresses">Dress</option>
                      <option value="outerwear">Jacket / Coat</option>
                      <option value="shoes">Shoes</option>
                    </Select>
                  </div>
                  <div>
                    <Label>What color is it? (Optional)</Label>
                    <Input name="color" placeholder="e.g. Black, Floral" />
                  </div>
                  <Button type="submit" className="w-full mt-2" isLoading={shoppingMutation.isPending}>
                    Check Wardrobe <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </form>
              </div>

              {shoppingMutation.data && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-secondary/50 rounded-3xl p-6 border border-border"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center shadow-sm shrink-0">
                      <Sparkles className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium mb-1">
                        {shoppingMutation.data.similarItemsCount > 0 
                          ? `You already own ${shoppingMutation.data.similarItemsCount} similar items.` 
                          : "This would be a unique addition!"}
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {shoppingMutation.data.advice}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
