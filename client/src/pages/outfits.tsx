import { Layout } from "@/components/layout";
import { useOutfits, useDeleteOutfit, useRenameOutfit } from "@/hooks/use-outfits";
import { motion } from "framer-motion";
import { Loader2, Plus, Trash2, CalendarHeart, Pencil } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useT } from "@/i18n/LanguageContext";

export default function OutfitsPage() {
  const { data: outfits, isLoading } = useOutfits();
  const deleteMutation = useDeleteOutfit();
  const renameMutation = useRenameOutfit();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const { t } = useT();

  return (
    <Layout title={t.outfits.title} showAdd addHref="/outfits/new">
      <div className="px-6 py-6 space-y-6">

        {/* OOTD Banner */}
        <div className="bg-primary text-primary-foreground rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="relative z-10 w-2/3">
            <h2 className="text-2xl font-display font-bold mb-2">{t.outfits.ootdTitle}</h2>
            <p className="text-primary-foreground/80 text-sm mb-4">{t.outfits.ootdSubtitle}</p>
            <Link href="/outfits/new" className="inline-flex items-center text-sm font-semibold bg-white text-black px-4 py-2 rounded-full">
              {t.outfits.logToday} <Plus className="w-4 h-4 ml-1" />
            </Link>
          </div>
          <CalendarHeart className="absolute -right-6 -bottom-6 w-40 h-40 opacity-10 text-white" />
        </div>

        {/* List */}
        <h3 className="font-display font-semibold text-xl pt-4">{t.outfits.savedLooks}</h3>

        {isLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : outfits?.length === 0 ? (
          <div className="text-center py-12 px-4 border-2 border-dashed border-border rounded-3xl">
            <p className="text-muted-foreground mb-4">{t.outfits.empty}</p>
            <Link href="/outfits/new" className="text-primary font-medium hover:underline">
              {t.outfits.createFirst}
            </Link>
          </div>
        ) : (
          <div className="space-y-6 pb-8">
            {outfits?.map((outfit, i) => (
              <motion.div
                key={outfit.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-card rounded-3xl shadow-lg border border-border/50 overflow-hidden group"
              >
                {outfit.imageUrl ? (
                  <img src={outfit.imageUrl} alt={outfit.name || t.outfits.untitled} className="w-full h-64 object-cover" />
                ) : (
                  <div className="flex h-64 bg-secondary/30 p-2 gap-2">
                    {outfit.clothes.slice(0, 3).map((c, j) => (
                      <div key={j} className="flex-1 rounded-xl overflow-hidden shadow-sm">
                        <img src={c.imageUrl} className="w-full h-full object-cover" alt="item" />
                      </div>
                    ))}
                    {outfit.clothes.length === 0 && (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        {t.outfits.emptyOutfit}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5 flex items-center justify-between">
                  <div>
                    {editingId === outfit.id ? (
                      <div className="flex gap-2 items-center">
                        <input
                          className="border rounded-xl px-2 py-1 text-sm font-bold w-full"
                          value={editingName}
                          onChange={e => setEditingName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              renameMutation.mutate({ id: outfit.id, name: editingName });
                              setEditingId(null);
                            }
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                        />
                        <button onClick={() => { renameMutation.mutate({ id: outfit.id, name: editingName }); setEditingId(null); }} className="text-primary font-bold text-sm">✓</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-lg">{outfit.name || t.outfits.untitled}</h4>
                        <button onClick={() => { setEditingId(outfit.id); setEditingName(outfit.name || ''); }} className="text-muted-foreground hover:text-primary">
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {new Date(outfit.date || outfit.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      if (confirm(t.outfits.deleteConfirm)) deleteMutation.mutate(outfit.id);
                    }}
                    className="p-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
