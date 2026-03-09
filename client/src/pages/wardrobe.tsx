import { useState } from "react";
import { Layout } from "@/components/layout";
import { ClothingCard } from "@/components/clothing-card";
import { useClothes, useDeleteClothing } from "@/hooks/use-clothes";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, Loader2, Sparkles } from "lucide-react";
import { Input } from "@/components/ui-elements";
import { Link } from "wouter";

const CATEGORIES = ["All", "tops", "bottoms", "dresses", "shoes", "outerwear", "accessories"];

export default function WardrobePage() {
  const { data: clothes, isLoading } = useClothes();
  const deleteMutation = useDeleteClothing();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filteredClothes = clothes?.filter((item) => {
    const matchesCategory = activeCategory === "All" || item.category.toLowerCase() === activeCategory;
    const matchesSearch = !search || 
      item.color?.toLowerCase().includes(search.toLowerCase()) || 
      item.brand?.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <Layout title="My Closet" showAdd addHref="/add">
      <div className="px-6 pt-2 pb-6 space-y-6">
        
        {/* Search & Filter */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search color, brand..." 
              className="pl-11 py-3"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search"
            />
          </div>
          <button 
            className="w-12 h-12 flex items-center justify-center bg-secondary rounded-xl text-foreground transition-colors"
            data-testid="button-filter"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>

        {/* Categories (Horizontal Scroll) */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-6 px-6">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              data-testid={`filter-${cat.toLowerCase()}`}
              className={`
                whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300
                ${activeCategory === cat 
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' 
                  : 'bg-secondary text-secondary-foreground'}
              `}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>

        {/* Count */}
        {!isLoading && clothes && (
          <p className="text-sm text-muted-foreground">
            {filteredClothes?.length ?? 0} {filteredClothes?.length === 1 ? 'item' : 'items'}
          </p>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredClothes?.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Nothing here yet</h3>
            <p className="text-muted-foreground mb-6">Add your first clothing item to get started.</p>
            <Link 
              href="/add"
              className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium"
              data-testid="link-add-first-item"
            >
              Add Item
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredClothes?.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                data-testid={`card-clothing-${item.id}`}
              >
                <ClothingCard 
                  item={item} 
                  onDelete={(id) => {
                    if (confirm("Remove this item from your closet?")) {
                      deleteMutation.mutate(id);
                    }
                  }} 
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
