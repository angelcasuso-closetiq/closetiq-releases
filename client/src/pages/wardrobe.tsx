import { useState } from "react";
import { Layout } from "@/components/layout";
import { ClothingCard } from "@/components/clothing-card";
import { useClothes, useDeleteClothing } from "@/hooks/use-clothes";
import { Search, SlidersHorizontal, Loader2, Sparkles, X, Check } from "lucide-react";
import { Input } from "@/components/ui-elements";
import { Link } from "wouter";
import { useT } from "@/i18n/LanguageContext";

const CATEGORY_KEYS = ["all","polos","blusas","casacas","abrigos","pantalones","shorts","faldas","vestidos","deportivo","lenceria","zapatos","accesorios","playa","nieve","pijama","fiesta"] as const;
type CategoryKey = typeof CATEGORY_KEYS[number];
const COLORS = ["negro","blanco","gris","beige","navy","rojo","rosa","verde","camel","azul","amarillo","naranja","morado","crema","khaki"];
const SEASONS: [string,string][] = [["all","Todas"],["spring","Primavera"],["summer","Verano"],["fall","Otoño"],["winter","Invierno"]];
const STYLES: [string,string][] = [["","Todos"],["casual","Casual"],["formal","Formal"],["sport","Deportivo"],["evening","Noche"],["work","Trabajo"],["party","Fiesta"]];
const FABRICS = ["","algodon","poliester","seda","lino","lana","denim","cuero","encaje","terciopelo","modal","viscosa","lycra"];
const COLOR_HEX: Record<string,string> = {negro:"#1a1a1a",blanco:"#f8f8f8",gris:"#8a8a8a",beige:"#d9c9a8",navy:"#1b2a4a",rojo:"#d03030",rosa:"#f06090",verde:"#3d9b5e",camel:"#c19a6b",azul:"#3b7bc8",amarillo:"#f5c842",naranja:"#f07020",morado:"#8b5cf6",crema:"#f5edd6",khaki:"#bdb76b"};
const COLOR_ES_EN: Record<string,string[]> = {negro:["black","negro"],blanco:["white","blanco"],gris:["gray","grey","gris"],beige:["beige"],navy:["navy"],rojo:["red","rojo"],rosa:["pink","rosa"],verde:["green","verde"],camel:["camel","brown"],azul:["blue","azul"],amarillo:["yellow","amarillo"],naranja:["orange","naranja"],morado:["purple","morado"],crema:["cream","crema"],khaki:["khaki"]};
const CAT_TR: Record<string,string[]> = {polos:["polos","polo","shirt","t-shirt","top","tops"],blusas:["blusas","blusa","shirt","top","tops"],casacas:["casacas","casaca","jacket","blazer","outerwear"],abrigos:["abrigos","abrigo","coat","outerwear"],pantalones:["pantalones","pantalon","pants","trousers","bottoms"],shorts:["shorts","short"],faldas:["faldas","falda","skirt"],vestidos:["vestidos","vestido","dress","dresses"],deportivo:["deportivo","sport","athletic"],lenceria:["lenceria","underwear"],zapatos:["zapatos","zapato","shoes","shoe","boots","sneakers"],accesorios:["accesorios","accesorio","accessories","bag","belt","hat"],
  playa:["playa","beach","bikini","swimwear","traje de bano"],
  nieve:["nieve","snow","ski","snowboard"],
  pijama:["pijama","pajama","sleepwear","pjs"],
  fiesta:["fiesta","party","cocktail","gala","noche"]};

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

  const toggleColor = (c: string) => setPendingColors(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
  const openFilters = () => { setPendingColors(filterColors); setPendingSeason(filterSeason); setPendingStyle(filterStyle); setPendingFabric(filterFabric); setPendingCategory(filterCategory); setShowFilters(true); };
  const applyFilters = () => { setFilterColors(pendingColors); setFilterSeason(pendingSeason); setFilterStyle(pendingStyle); setFilterFabric(pendingFabric); setFilterCategory(pendingCategory); setShowFilters(false); };
  const clearFilters = () => { setFilterColors([]); setFilterSeason(""); setFilterStyle(""); setFilterFabric(""); setFilterCategory(""); setPendingColors([]); setPendingSeason(""); setPendingStyle(""); setPendingFabric(""); setPendingCategory(""); };
  const activeFilterCount = filterColors.length + (filterSeason?1:0) + (filterStyle?1:0) + (filterFabric?1:0) + (filterCategory?1:0);

  const filteredClothes = clothes?.filter((item) => {
    const mc = activeCategory === "all" || (CAT_TR[activeCategory]||[activeCategory]).some(tr => item.category.toLowerCase().includes(tr));
    const ms = !search || item.color?.toLowerCase().includes(search.toLowerCase()) || item.brand?.toLowerCase().includes(search.toLowerCase()) || item.category.toLowerCase().includes(search.toLowerCase());
    const mcol = filterColors.length === 0 || filterColors.some(fc => (COLOR_ES_EN[fc]||[fc]).some(tr => item.color?.toLowerCase().includes(tr)));
    const msea = !filterSeason || filterSeason === "all" || item.season === filterSeason;
    const mst = !filterStyle || item.style === filterStyle;
    const mfab = !filterFabric || (item as any).fabric === filterFabric;
    const mcat = !filterCategory || (CAT_TR[filterCategory]||[filterCategory]).some(tr => item.category.toLowerCase().includes(tr) || (item as any).category2?.toLowerCase().includes(tr));
    return mc && ms && mcol && msea && mst && mfab && mcat;
  });

  return (
    <Layout title={t.wardrobe.title} showAdd addHref="/add">
      {showFilters && (
        <div className="fixed inset-0 z-[200] flex items-end" onClick={() => setShowFilters(false)}>
          <div className="w-full bg-white dark:bg-zinc-900 rounded-t-3xl flex flex-col" style={{height:"85vh"}} onClick={e => e.stopPropagation()}>
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-700">
              <span className="text-lg font-bold">Filtros</span>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && <button type="button" onClick={clearFilters} className="text-sm font-semibold text-primary">Limpiar ({activeFilterCount})</button>}
                <button type="button" onClick={() => setShowFilters(false)} className="p-2 rounded-full bg-secondary"><X className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <div>
                <p className="text-sm font-bold mb-3">Tipo de prenda</p>
                <div className="flex flex-wrap gap-2">
                  {[["","Todas"],["polos","Polos"],["blusas","Blusas"],["casacas","Casacas"],["abrigos","Abrigos"],["pantalones","Pantalones"],["shorts","Shorts"],["faldas","Faldas"],["vestidos","Vestidos"],["deportivo","Deportivo"],["lenceria","Lencería"],["zapatos","Zapatos"],["accesorios","Accesorios"],["playa","Playa"],["nieve","Nieve"],["pijama","Pijama"],["fiesta","Fiesta"]].map(([val,label]) => (
                    <button key={val} type="button" onClick={() => setPendingCategory(pendingCategory===val?"":val)} className={`px-4 py-2 rounded-full text-xs font-medium border ${pendingCategory===val?"bg-primary text-primary-foreground border-primary":"bg-secondary border-border"}`}>{label}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold mb-3">Color</p>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map(color => { const active = pendingColors.includes(color); return (
                    <button key={color} type="button" onClick={() => toggleColor(color)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${active?"bg-primary text-primary-foreground border-primary":"bg-secondary border-border"}`}>
                      <span className="w-3 h-3 rounded-full shrink-0" style={{backgroundColor:COLOR_HEX[color]||"#888"}} />{color}{active && <Check className="w-3 h-3" />}
                    </button>
                  );})}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold mb-3">Temporada</p>
                <div className="flex flex-wrap gap-2">
                  {SEASONS.map(([val,label]) => <button key={val} type="button" onClick={() => setPendingSeason(pendingSeason===val?"":val)} className={`px-4 py-2 rounded-full text-xs font-medium border ${pendingSeason===val?"bg-primary text-primary-foreground border-primary":"bg-secondary border-border"}`}>{label}</button>)}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold mb-3">Estilo</p>
                <div className="flex flex-wrap gap-2">
                  {STYLES.map(([val,label]) => <button key={val} type="button" onClick={() => setPendingStyle(pendingStyle===val?"":val)} className={`px-4 py-2 rounded-full text-xs font-medium border ${pendingStyle===val?"bg-primary text-primary-foreground border-primary":"bg-secondary border-border"}`}>{label}</button>)}
                </div>
              </div>
              <div>
                <p className="text-sm font-bold mb-3">Tipo de tela</p>
                <div className="flex flex-wrap gap-2">
                  {FABRICS.map(f => <button key={f} type="button" onClick={() => setPendingFabric(pendingFabric===f?"":f)} className={`px-4 py-2 rounded-full text-xs font-medium border capitalize ${pendingFabric===f?"bg-primary text-primary-foreground border-primary":"bg-secondary border-border"}`}>{f||"Todas"}</button>)}
                </div>
              </div>
            </div>
            <div className="shrink-0 px-6 py-5 border-t border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <button type="button" onClick={applyFilters} className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold text-base">✓ Aplicar filtros</button>
            </div>
          </div>
        </div>
      )}
      <div className="px-6 pt-2 pb-6 space-y-6">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input placeholder={t.wardrobe.searchPlaceholder} className="pl-11 py-3" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search" />
          </div>
          <button type="button" onClick={openFilters} className={"relative w-12 h-12 flex items-center justify-center rounded-xl transition-colors "+(activeFilterCount>0?"bg-primary text-primary-foreground":"bg-secondary text-foreground")} data-testid="button-filter">
            <SlidersHorizontal className="w-5 h-5" />
            {activeFilterCount > 0 && <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center">{activeFilterCount}</span>}
          </button>
        </div>
        {activeFilterCount > 0 && (
          <div className="flex gap-2 flex-wrap">
            {filterColors.map(c => <span key={c} className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium"><span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:COLOR_HEX[c]||"#888"}} />{c}<button onClick={() => setFilterColors(prev => prev.filter(x => x !== c))}><X className="w-3 h-3" /></button></span>)}
            {filterSeason && filterSeason !== "all" && <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">{SEASONS.find(([v]) => v===filterSeason)?.[1]}<button onClick={() => setFilterSeason("")}><X className="w-3 h-3" /></button></span>}
            {filterStyle && <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">{STYLES.find(([v]) => v===filterStyle)?.[1]}<button onClick={() => setFilterStyle("")}><X className="w-3 h-3" /></button></span>}
            {filterFabric && <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium capitalize">{filterFabric}<button onClick={() => setFilterFabric("")}><X className="w-3 h-3" /></button></span>}
            {filterCategory && <span className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium capitalize">{filterCategory}<button onClick={() => setFilterCategory("")}><X className="w-3 h-3" /></button></span>}
          </div>
        )}
        <div className="flex gap-2 overflow-x-scroll pb-2 -mx-6 px-6 scrollbar-hide">
          {CATEGORY_KEYS.map((cat) => (
            <button key={cat} onClick={() => setActiveCategory(cat)} data-testid={"filter-"+cat} className={"whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-300 "+(activeCategory===cat?"bg-primary text-primary-foreground shadow-md shadow-primary/20":"bg-secondary text-secondary-foreground")}>{t.wardrobe.categories[cat]}</button>
          ))}
        </div>
        {!isLoading && clothes && <p className="text-sm text-muted-foreground">{t.wardrobe.itemCount(filteredClothes?.length ?? 0)}</p>}
        {isLoading ? (
          <div className="flex justify-center items-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : filteredClothes?.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-20 h-20 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4"><Sparkles className="w-10 h-10 text-muted-foreground" /></div>
            <h3 className="text-xl font-semibold mb-2">{t.wardrobe.empty.title}</h3>
            <p className="text-muted-foreground mb-6">{t.wardrobe.empty.subtitle}</p>
            <Link href="/add" className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium" data-testid="link-add-first-item">{t.wardrobe.empty.addButton}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredClothes?.map((item) => (
              <div key={item.id} data-testid={"card-clothing-"+item.id}>
                <ClothingCard item={item} onDelete={(id) => { if (confirm(t.wardrobe.deleteConfirm)) { deleteMutation.mutate(id); } }} />
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
