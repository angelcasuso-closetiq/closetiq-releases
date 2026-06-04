import { Layout } from "@/components/layout";
import { useOutfits, useDeleteOutfit, useRenameOutfit } from "@/hooks/use-outfits";
import { useInspiration, useAddInspiration, useDeleteInspiration } from "@/hooks/use-inspiration";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Plus, Trash2, CalendarHeart, Pencil, X, ZoomIn, Images, BookOpen, Share2 } from "lucide-react";
import { Link } from "wouter";
import { useState, useRef } from "react";
import { useT } from "@/i18n/LanguageContext";

export default function OutfitsPage() {
  const { data: outfits, isLoading } = useOutfits();
  const { data: inspiration = [], isLoading: inspoLoading } = useInspiration();
  const deleteMutation = useDeleteOutfit();
  const renameMutation = useRenameOutfit();
  const addInspoMutation = useAddInspiration();
  const deleteInspoMutation = useDeleteInspiration();
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [zoomedCloth, setZoomedCloth] = useState(null);
  const [tab, setTab] = useState("looks");
  const fileRef = useRef(null);
  const { t } = useT();

  const handleShare = async (outfit: any) => {
    const text = `Mira mi look "${outfit.name || 'Mi outfit'}" creado con ClosetIQ ✨
https://closetiq.online`;
    if (navigator.share) {
      try {
        const shareData: any = { title: 'ClosetIQ — Mi Look', text };
        if (outfit.imageUrl) {
          const res = await fetch(outfit.imageUrl);
          const blob = await res.blob();
          const file = new File([blob], 'look.jpg', { type: blob.type });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            shareData.files = [file];
          }
        }
        await navigator.share(shareData);
      } catch (e) {
        if ((e as any)?.name !== 'AbortError') {
          await navigator.clipboard.writeText(text);
          alert('Link copiado al portapapeles');
        }
      }
    } else {
      await navigator.clipboard.writeText(text);
      alert('Link copiado al portapapeles');
    }
  };

  const handleInspoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addInspoMutation.mutate({ file });
  };

  return (
    <Layout title={t.outfits.title} showAdd addHref="/outfits/new">
      <div className="px-6 py-6 space-y-6">

        {/* Tabs */}
        <div className="flex gap-2 bg-secondary/40 p-1 rounded-2xl">
          <button
            onClick={() => setTab("looks")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "looks" ? "bg-background shadow text-foreground" : "text-muted-foreground"}`}
          >
            <BookOpen className="w-4 h-4" /> Mis Looks
          </button>
          <button
            onClick={() => setTab("inspo")}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${tab === "inspo" ? "bg-background shadow text-foreground" : "text-muted-foreground"}`}
          >
            <Images className="w-4 h-4" /> Inspiración
          </button>
        </div>

        {tab === "looks" && (
          <>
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
                    <div className="relative cursor-pointer" onClick={() => setSelectedOutfit(outfit)}>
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
                      <div className="absolute top-3 right-3 bg-black/40 rounded-full p-1.5">
                        <ZoomIn className="w-4 h-4 text-white" />
                      </div>
                    </div>

                    <div className="p-5 flex items-center justify-between">
                      <div className="flex-1">
                        {editingId === outfit.id ? (
                          <div className="flex gap-2 items-center">
                            <input
                              className="border rounded-xl px-2 py-1 text-sm font-bold w-full"
                              value={editingName}
                              onChange={e => setEditingName(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === "Enter") { renameMutation.mutate({ id: outfit.id, name: editingName }); setEditingId(null); }
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              autoFocus
                            />
                            <button onClick={() => { renameMutation.mutate({ id: outfit.id, name: editingName }); setEditingId(null); }} className="text-primary font-bold text-sm">✓</button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-lg">{outfit.name || t.outfits.untitled}</h4>
                            <button onClick={() => { setEditingId(outfit.id); setEditingName(outfit.name || ""); }} className="text-muted-foreground hover:text-primary">
                              <Pencil className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        <p className="text-sm text-muted-foreground">
                          {new Date(outfit.date || outfit.createdAt).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}
                        </p>
                      </div>
                      <button
                        onClick={() => handleShare(outfit)}
                        className="p-3 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full transition-colors"
                      >
                        <Share2 className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => { if (confirm(t.outfits.deleteConfirm)) deleteMutation.mutate(outfit.id); }}
                        className="p-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "inspo" && (
          <div className="space-y-4 pb-8">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-xl">Mi Inspiración</h3>
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-semibold"
              >
                <Plus className="w-4 h-4" /> Agregar
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleInspoUpload} />
            </div>

            {inspoLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : inspiration.length === 0 ? (
              <div className="text-center py-12 px-4 border-2 border-dashed border-border rounded-3xl">
                <Images className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-40" />
                <p className="text-muted-foreground mb-2">Agrega fotos de looks que te inspiren</p>
                <p className="text-sm text-muted-foreground">De internet, revista o tu galería</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {inspiration.map((photo, i) => (
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="relative rounded-2xl overflow-hidden aspect-square bg-secondary cursor-pointer"
                    onClick={() => setSelectedPhoto(photo)}
                  >
                    <img src={photo.imageUrl} className="w-full h-full object-cover" alt={photo.title || "inspiration"} />
                    <button
                      onClick={(e) => { e.stopPropagation(); if (confirm("¿Eliminar esta foto?")) deleteInspoMutation.mutate(photo.id); }}
                      className="absolute top-2 right-2 bg-black/50 rounded-full p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-white" />
                    </button>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Outfit Detail Modal */}
      <AnimatePresence>
        {selectedOutfit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 flex flex-col"
            onClick={() => setSelectedOutfit(null)}
          >
            <div className="flex justify-between items-center p-4">
              <h2 className="text-white font-bold text-lg">{selectedOutfit.name || t.outfits.untitled}</h2>
              <button className="text-white p-2"><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3" onClick={e => e.stopPropagation()}>
              {selectedOutfit.clothes.map((c, i) => (
                <div key={i} className="bg-white/10 rounded-2xl p-3 flex gap-3 items-center cursor-pointer" onClick={() => setZoomedCloth(c)}>
                  <img src={c.imageUrl} className="w-20 h-20 object-cover rounded-xl" alt="" />
                  <div className="text-white">
                    <p className="font-semibold capitalize">{c.detectedType || c.category}</p>
                    <p className="text-sm text-white/70 capitalize">{c.color} · {c.style}</p>
                    {c.brand && <p className="text-sm text-white/70">{c.brand}</p>}
                    {c.fabric && <p className="text-sm text-white/70 capitalize">{c.fabric}</p>}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cloth Zoom Modal */}
      <AnimatePresence>
        {zoomedCloth && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex flex-col"
            onClick={() => setZoomedCloth(null)}
          >
            <button className="absolute top-4 right-4 text-white p-2 z-10" onClick={() => setZoomedCloth(null)}>
              <X className="w-6 h-6" />
            </button>
            <div className="flex-1 flex items-center justify-center p-4 overflow-hidden" onClick={e => e.stopPropagation()}>
              <img
                src={zoomedCloth.imageUrl}
                className="w-full object-contain rounded-2xl"
                style={{ touchAction: 'pinch-zoom', maxHeight: '65vh' }}
                alt=""
              />
            </div>
            <div className="p-6 text-white space-y-2" onClick={e => e.stopPropagation()}>
              <p className="font-bold text-xl capitalize">{zoomedCloth.detectedType || zoomedCloth.category}</p>
              <div className="flex flex-wrap gap-2">
                {zoomedCloth.color && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.color}</span>}
                {zoomedCloth.style && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.style}</span>}
                {zoomedCloth.brand && <span className="bg-white/20 px-3 py-1 rounded-full text-sm">{zoomedCloth.brand}</span>}
                {zoomedCloth.fabric && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.fabric}</span>}
                {zoomedCloth.season && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.season}</span>}
                {zoomedCloth.pattern && <span className="bg-white/20 px-3 py-1 rounded-full text-sm capitalize">{zoomedCloth.pattern}</span>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inspiration Photo Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center"
            onClick={() => setSelectedPhoto(null)}
          >
            <button className="absolute top-4 right-4 text-white p-2"><X className="w-6 h-6" /></button>
            <img src={selectedPhoto.imageUrl} className="max-w-full max-h-full object-contain rounded-2xl" alt="" />
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}
