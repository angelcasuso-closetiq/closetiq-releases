import { useState } from "react";
import { Layout } from "@/components/layout";
import { ClothingCard } from "@/components/clothing-card";
import { useClothes, useDeleteClothing } from "@/hooks/use-clothes";
import { motion } from "framer-motion";
import { Search, SlidersHorizontal, Loader2, Sparkles } from "lucide-react";
import { Input } from "@/components/ui-elements";
import { Link } from "wouter";
import { useT } from "@/i18n/LanguageContext";

const CATEGORY_KEYS = ["all", "polos", "blusas", "casacas", "abrigos", "pantalones", "shorts", "faldas", "vestidos", "deportivo", "lenceria", "zapatos", "accesorios"] as const;
type CategoryKey = typeof CATEGORY_KEYS[number];

export default function WardrobePage() {
  const { data: clothes, isLoading } = useClothes();
  const deleteMutation = useDeleteClothing();
  const { t } = useT();
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("all");
  const [search, setSearch] = useState("");

  const filteredClothes = clothes?.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category.toLowerCase() === activeCategory;
    const matchesSearch = !search ||
      item.color?.toLowerCase().includes(search.toLowerCase()) ||
      item.brand?.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <Layout title={t.wardrobe.title} showAdd addHref="/add">
      <div className="px-6 pt-2 pb-6 space-y-6">

        {/* Search & Filter */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder={t.wardrobe.searchPlaceholder}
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

        {/* Categories */}
        <div className="flex gap-2 overflow-x-scroll pb-2 -mx-6 px-6 scrollbar-hide">
          {CATEGORY_KEYS.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              data-testid={`filter-${cat}`}
              className={`
                whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300
                ${activeCategory === cat
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'bg-secondary text-secondary-foreground'}
              `}
            >
              {t.wardrobe.categories[cat]}
            </button>
          ))}
        </div>

        {/* Count */}
        {!isLoading && clothes && (
          <p className="text-sm text-muted-foreground">
            {t.wardrobe.itemCount(filteredClothes?.length ?? 0)}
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
            <h3 className="text-xl font-semibold mb-2">{t.wardrobe.empty.title}</h3>
            <p className="text-muted-foreground mb-6">{t.wardrobe.empty.subtitle}</p>
            <Link
              href="/add"
              className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium"
              data-testid="link-add-first-item"
            >
              {t.wardrobe.empty.addButton}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredClothes?.map((item, i) => (
              <div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                data-testid={`card-clothing-${item.id}`}
              >
                <ClothingCard
                  item={item}
                  onDelete={(id) => {
                    if (confirm(t.wardrobe.deleteConfirm)) {
                      deleteMutation.mutate(id);
                    }
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
