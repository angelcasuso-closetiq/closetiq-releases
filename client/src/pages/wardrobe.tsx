import { useState } from "react";
import { Layout } from "@/components/layout";
import { ClothingCard } from "@/components/clothing-card";
import { useClothes, useDeleteClothing } from "@/hooks/use-clothes";
import {
  Search,
  SlidersHorizontal,
  Loader2,
  Sparkles,
  X,
  Check,
} from "lucide-react";
import { Input } from "@/components/ui-elements";
import { Link } from "wouter";
import { useT } from "@/i18n/LanguageContext";

const CATEGORY_KEYS = [
  "all",
  "polos",
  "blusas",
  "casacas",
  "abrigos",
  "pantalones",
  "shorts",
  "faldas",
  "vestidos",
  "deportivo",
  "lenceria",
  "zapatos",
  "accesorios",
] as const;
type CategoryKey = (typeof CATEGORY_KEYS)[number];

const COLORS = [
  "negro",
  "blanco",
  "gris",
  "beige",
  "navy",
  "rojo",
  "rosa",
  "verde",
  "camel",
  "azul",
  "amarillo",
  "naranja",
  "morado",
  "crema",
  "khaki",
];
const SEASONS: [string, string][] = [
  ["all", "Todas"],
  ["spring", "Primavera"],
  ["summer", "Verano"],
  ["fall", "Otoño"],
  ["winter", "Invierno"],
];
const STYLES: [string, string][] = [
  ["", "Todos"],
  ["casual", "Casual"],
  ["formal", "Formal"],
  ["sport", "Deportivo"],
  ["evening", "Noche"],
  ["work", "Trabajo"],
];
const FABRICS = [
  "",
  "algodon",
  "poliester",
  "seda",
  "lino",
  "lana",
  "denim",
  "cuero",
  "encaje",
  "terciopelo",
  "modal",
  "viscosa",
];

const COLOR_HEX: Record<string, string> = {
  negro: "#1a1a1a",
  blanco: "#f8f8f8",
  gris: "#8a8a8a",
  beige: "#d9c9a8",
  navy: "#1b2a4a",
  rojo: "#d03030",
  rosa: "#f06090",
  verde: "#3d9b5e",
  camel: "#c19a6b",
  azul: "#3b7bc8",
  amarillo: "#f5c842",
  naranja: "#f07020",
  morado: "#8b5cf6",
  crema: "#f5edd6",
  khaki: "#bdb76b",
};

const COLOR_ES_EN: Record<string, string[]> = {
  negro: ["black", "negro"],
  blanco: ["white", "blanco"],
  gris: ["gray", "grey", "gris"],
  beige: ["beige"],
  navy: ["navy"],
  rojo: ["red", "rojo"],
  rosa: ["pink", "rosa"],
  verde: ["green", "verde"],
  camel: ["camel", "brown"],
  azul: ["blue", "azul"],
  amarillo: ["yellow", "amarillo"],
  naranja: ["orange", "naranja"],
  morado: ["purple", "morado", "violet"],
  crema: ["cream", "crema"],
  khaki: ["khaki"],
};

const CAT_TRANSLATIONS: Record<string, string[]> = {
  polos: ["polos", "polo", "shirt", "t-shirt", "tee", "top", "tops"],
  blusas: ["blusas", "blusa", "shirt", "top", "tops"],
  casacas: ["casacas", "casaca", "jacket", "blazer", "outerwear"],
  abrigos: ["abrigos", "abrigo", "coat", "outerwear"],
  pantalones: ["pantalones", "pantalon", "pants", "trousers", "bottoms"],
  shorts: ["shorts", "short"],
  faldas: ["faldas", "falda", "skirt"],
  vestidos: ["vestidos", "vestido", "dress", "dresses"],
  deportivo: ["deportivo", "sport", "athletic"],
  lenceria: ["lenceria", "underwear"],
  zapatos: ["zapatos", "zapato", "shoes", "shoe", "boots", "sneakers"],
  accesorios: ["accesorios", "accesorio", "accessories", "bag", "belt", "hat"],
};

export default function WardrobePage() {
  const { data: clothes, isLoading } = useClothes();
  const deleteMutation = useDeleteClothing();
  const { t } = useT();
  const [activeCategory, setActiveCategory] = useState<CategoryKey>("all");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterColors, setFilterColors] = useState<string[]>([]);
  const [filterSeason, setFilterSeason] = useState("");
  const [filterStyle, setFilterStyle] = useState("");
  const [filterFabric, setFilterFabric] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [pendingColors, setPendingColors] = useState<string[]>([]);
  const [pendingSeason, setPendingSeason] = useState("");
  const [pendingStyle, setPendingStyle] = useState("");
  const [pendingFabric, setPendingFabric] = useState("");
  const [pendingCategory, setPendingCategory] = useState("");

  const toggleColor = (c: string) =>
    setPendingColors((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );

  const openFilters = () => {
    setPendingColors(filterColors);
    setPendingSeason(filterSeason);
    setPendingStyle(filterStyle);
    setPendingFabric(filterFabric);
    setPendingCategory(filterCategory);
    setShowFilters(true);
  };

  const applyFilters = () => {
    setFilterColors(pendingColors);
    setFilterSeason(pendingSeason);
    setFilterStyle(pendingStyle);
    setFilterFabric(pendingFabric);
    setFilterCategory(pendingCategory);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setFilterColors([]);
    setFilterSeason("");
    setFilterStyle("");
    setFilterFabric("");
    setFilterCategory("");
    setPendingColors([]);
    setPendingSeason("");
    setPendingStyle("");
    setPendingFabric("");
    setPendingCategory("");
  };

  const activeFilterCount =
    filterColors.length +
    (filterSeason ? 1 : 0) +
    (filterStyle ? 1 : 0) +
    (filterFabric ? 1 : 0) +
    (filterCategory ? 1 : 0);

  const filteredClothes = clothes?.filter((item) => {
    const matchesCategory =
      activeCategory === "all" ||
      (CAT_TRANSLATIONS[activeCategory] || [activeCategory]).some((tr) =>
        item.category.toLowerCase().includes(tr),
      );
    const matchesSearch =
      !search ||
      item.color?.toLowerCase().includes(search.toLowerCase()) ||
      item.brand?.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    const matchesColor =
      filterColors.length === 0 ||
      filterColors.some((fc) => {
        const translations = COLOR_ES_EN[fc] || [fc];
        return translations.some((tr) =>
          item.color?.toLowerCase().includes(tr),
        );
      });
    const matchesSeason =
      !filterSeason || filterSeason === "all" || item.season === filterSeason;
    const matchesStyle = !filterStyle || item.style === filterStyle;
    const matchesFabric =
      !filterFabric || (item as any).fabric === filterFabric;
    const matchesCategoryFilter =
      !filterCategory ||
      (CAT_TRANSLATIONS[filterCategory] || [filterCategory]).some((tr) =>
        item.category.toLowerCase().includes(tr),
      );
    return (
      matchesCategory &&
      matchesSearch &&
      matchesColor &&
      matchesSeason &&
      matchesStyle &&
      matchesFabric &&
      matchesCategoryFilter
    );
  });

  return (
    <Layout title={t.wardrobe.title} showAdd addHref="/add">
      {showFilters && (
        <div
          className="fixed inset-0 z-50 bg-black/60"
          onClick={() => setShowFilters(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: "85vh",
              display: "flex",
              flexDirection: "column",
              background: "var(--background)",
              borderRadius: "24px 24px 0 0",
            }}
          >
            <div
              style={{
                flexShrink: 0,
                padding: "20px 24px 12px",
                borderBottom: "1px solid var(--border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "18px", fontWeight: "700" }}>
                Filtros
              </span>
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    style={{
                      fontSize: "12px",
                      color: "var(--primary)",
                      fontWeight: "600",
                    }}
                  >
                    Limpiar ({activeFilterCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  style={{
                    padding: "8px",
                    borderRadius: "50%",
                    background: "var(--secondary)",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "20px 24px",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
              }}
            >
              <div>
                <p
                  style={{
                    fontWeight: "700",
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  Tipo de prenda
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {[
                    ["", "Todas"],
                    ["polos", "Polos"],
                    ["blusas", "Blusas"],
                    ["casacas", "Casacas"],
                    ["abrigos", "Abrigos"],
                    ["pantalones", "Pantalones"],
                    ["shorts", "Shorts"],
                    ["faldas", "Faldas"],
                    ["vestidos", "Vestidos"],
                    ["deportivo", "Deportivo"],
                    ["lenceria", "Lencería"],
                    ["zapatos", "Zapatos"],
                    ["accesorios", "Accesorios"],
                  ].map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setPendingCategory(pendingCategory === val ? "" : val)
                      }
                      style={{
                        padding: "8px 16px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "500",
                        border:
                          pendingCategory === val
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                        background:
                          pendingCategory === val
                            ? "var(--primary)"
                            : "var(--secondary)",
                        color:
                          pendingCategory === val
                            ? "var(--primary-foreground)"
                            : "inherit",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p
                  style={{
                    fontWeight: "700",
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  Color
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {COLORS.map((color) => {
                    const active = pendingColors.includes(color);
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "6px 12px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: "500",
                          border: active
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                          background: active
                            ? "var(--primary)"
                            : "var(--secondary)",
                          color: active
                            ? "var(--primary-foreground)"
                            : "inherit",
                          cursor: "pointer",
                        }}
                      >
                        <span
                          style={{
                            width: "12px",
                            height: "12px",
                            borderRadius: "50%",
                            backgroundColor: COLOR_HEX[color] || "#888",
                            border: "1px solid rgba(0,0,0,0.1)",
                            flexShrink: 0,
                          }}
                        />
                        {color}
                        {active && <Check className="w-3 h-3" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p
                  style={{
                    fontWeight: "700",
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  Temporada
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {SEASONS.map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setPendingSeason(pendingSeason === val ? "" : val)
                      }
                      style={{
                        padding: "8px 16px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "500",
                        border:
                          pendingSeason === val
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                        background:
                          pendingSeason === val
                            ? "var(--primary)"
                            : "var(--secondary)",
                        color:
                          pendingSeason === val
                            ? "var(--primary-foreground)"
                            : "inherit",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p
                  style={{
                    fontWeight: "700",
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  Estilo
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {STYLES.map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setPendingStyle(pendingStyle === val ? "" : val)
                      }
                      style={{
                        padding: "8px 16px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "500",
                        border:
                          pendingStyle === val
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                        background:
                          pendingStyle === val
                            ? "var(--primary)"
                            : "var(--secondary)",
                        color:
                          pendingStyle === val
                            ? "var(--primary-foreground)"
                            : "inherit",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p
                  style={{
                    fontWeight: "700",
                    fontSize: "14px",
                    marginBottom: "12px",
                  }}
                >
                  Tipo de tela
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {FABRICS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() =>
                        setPendingFabric(pendingFabric === f ? "" : f)
                      }
                      style={{
                        padding: "8px 16px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "500",
                        textTransform: "capitalize",
                        border:
                          pendingFabric === f
                            ? "2px solid var(--primary)"
                            : "1px solid var(--border)",
                        background:
                          pendingFabric === f
                            ? "var(--primary)"
                            : "var(--secondary)",
                        color:
                          pendingFabric === f
                            ? "var(--primary-foreground)"
                            : "inherit",
                        cursor: "pointer",
                      }}
                    >
                      {f || "Todas"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              style={{
                flexShrink: 0,
                padding: "16px 24px 32px",
                borderTop: "1px solid var(--border)",
                background: "var(--background)",
              }}
            >
              <button
                type="button"
                onClick={applyFilters}
                style={{
                  width: "100%",
                  padding: "16px",
                  background: "var(--primary)",
                  color: "var(--primary-foreground)",
                  borderRadius: "16px",
                  fontWeight: "700",
                  fontSize: "16px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                ✓ Aplicar filtros
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="px-6 pt-2 pb-6 space-y-6">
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
            type="button"
            onClick={openFilters}
            className={
              "relative w-12 h-12 flex items-center justify-center rounded-xl transition-colors " +
              (activeFilterCount > 0
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-foreground")
            }
            data-testid="button-filter"
          >
            <SlidersHorizontal className="w-5 h-5" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {activeFilterCount > 0 && (
          <div className="flex gap-2 flex-wrap">
            {filterColors.map((c) => (
              <span
                key={c}
                className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: COLOR_HEX[c] || "#888" }}
                />
                {c}
                <button
                  onClick={() =>
                    setFilterColors((prev) => prev.filter((x) => x !== c))
                  }
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {filterSeason && filterSeason !== "all" && (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                {SEASONS.find(([v]) => v === filterSeason)?.[1]}
                <button onClick={() => setFilterSeason("")}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filterStyle && (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                {STYLES.find(([v]) => v === filterStyle)?.[1]}
                <button onClick={() => setFilterStyle("")}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filterFabric && (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium capitalize">
                {filterFabric}
                <button onClick={() => setFilterFabric("")}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filterCategory && (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium capitalize">
                {filterCategory}
                <button onClick={() => setFilterCategory("")}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}

        <div className="flex gap-2 overflow-x-scroll pb-2 -mx-6 px-6 scrollbar-hide">
          {CATEGORY_KEYS.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              data-testid={"filter-" + cat}
              className={
                "whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 " +
                (activeCategory === cat
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                  : "bg-secondary text-secondary-foreground")
              }
            >
              {t.wardrobe.categories[cat]}
            </button>
          ))}
        </div>

        {!isLoading && clothes && (
          <p className="text-sm text-muted-foreground">
            {t.wardrobe.itemCount(filteredClothes?.length ?? 0)}
          </p>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredClothes?.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">
              {t.wardrobe.empty.title}
            </h3>
            <p className="text-muted-foreground mb-6">
              {t.wardrobe.empty.subtitle}
            </p>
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
            {filteredClothes?.map((item) => (
              <div key={item.id} data-testid={"card-clothing-" + item.id}>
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
