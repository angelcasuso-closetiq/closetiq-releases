import { Layout } from "@/components/layout";
import { useOutfits, useDeleteOutfit } from "@/hooks/use-outfits";
import { motion } from "framer-motion";
import { Loader2, Plus, Trash2, CalendarHeart } from "lucide-react";
import { Link } from "wouter";

export default function OutfitsPage() {
  const { data: outfits, isLoading } = useOutfits();
  const deleteMutation = useDeleteOutfit();

  return (
    <Layout title="Lookbook" showAdd addHref="/outfits/new">
      <div className="px-6 py-6 space-y-6">
        
        {/* OOTD Banner */}
        <div className="bg-primary text-primary-foreground rounded-3xl p-6 shadow-xl relative overflow-hidden">
          <div className="relative z-10 w-2/3">
            <h2 className="text-2xl font-display font-bold mb-2">Outfit of the Day</h2>
            <p className="text-primary-foreground/80 text-sm mb-4">Document your daily style and save your favorite combinations.</p>
            <Link href="/outfits/new" className="inline-flex items-center text-sm font-semibold bg-white text-black px-4 py-2 rounded-full">
              Log Today <Plus className="w-4 h-4 ml-1" />
            </Link>
          </div>
          <CalendarHeart className="absolute -right-6 -bottom-6 w-40 h-40 opacity-10 text-white" />
        </div>

        {/* List */}
        <h3 className="font-display font-semibold text-xl pt-4">Saved Looks</h3>
        
        {isLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : outfits?.length === 0 ? (
          <div className="text-center py-12 px-4 border-2 border-dashed border-border rounded-3xl">
            <p className="text-muted-foreground mb-4">No outfits saved yet.</p>
            <Link href="/outfits/new" className="text-primary font-medium hover:underline">
              Create your first outfit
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
                {/* Visual Representation */}
                {outfit.imageUrl ? (
                  <img src={outfit.imageUrl} alt={outfit.name || "Outfit"} className="w-full h-64 object-cover" />
                ) : (
                  <div className="flex h-64 bg-secondary/30 p-2 gap-2">
                    {/* Collage of clothes */}
                    {outfit.clothes.slice(0, 3).map((c, j) => (
                      <div key={j} className="flex-1 rounded-xl overflow-hidden shadow-sm">
                        <img src={c.imageUrl} className="w-full h-full object-cover" alt="item" />
                      </div>
                    ))}
                    {outfit.clothes.length === 0 && (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        Empty outfit
                      </div>
                    )}
                  </div>
                )}

                {/* Details */}
                <div className="p-5 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-lg">{outfit.name || "Untitled Look"}</h4>
                    <p className="text-sm text-muted-foreground">
                      {new Date(outfit.date || outfit.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => {
                      if(confirm("Delete this outfit?")) deleteMutation.mutate(outfit.id);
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
