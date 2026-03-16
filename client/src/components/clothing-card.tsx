import { Trash2, X, Info } from "lucide-react";
import { type Clothing } from "@shared/schema";
import { useState } from "react";

interface ClothingCardProps {
  item: Clothing;
  onDelete?: (id: number) => void;
  selectable?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

export function ClothingCard({
  item,
  onDelete,
  selectable,
  selected,
  onClick,
}: ClothingCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      {/* MODAL DE ZOOM Y CARACTERÍSTICAS */}
      {expanded && (
        <div
          className="fixed inset-0 bg-black/95 flex items-center justify-center z-[100] p-4 md:p-10"
          onClick={() => setExpanded(false)}
        >
          <div 
            className="bg-zinc-900 border border-white/10 rounded-3xl overflow-hidden max-w-5xl w-full flex flex-col md:flex-row shadow-2xl"
            onClick={(e) => e.stopPropagation()} // Evita que se cierre al tocar los datos
          >
            {/* Imagen a la izquierda */}
            <div className="md:w-2/3 bg-black flex items-center justify-center p-2">
              <img
                src={item.imageUrl}
                className="max-h-[70vh] object-contain"
              />
            </div>

            {/* Panel de Datos a la derecha */}
            <div className="md:w-1/3 p-8 text-white flex flex-col gap-6 relative">
              <button 
                onClick={() => setExpanded(false)}
                className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-white/50" />
              </button>

              <div>
                <h2 className="text-3xl font-bold capitalize mb-1">{item.category}</h2>
                <p className="text-primary font-medium text-lg capitalize">{item.color} • {item.style || "Estilo Libre"}</p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-6">
                <h3 className="text-sm uppercase tracking-widest text-white/40 font-semibold">Especificaciones</h3>
                
                {/* Aquí mostramos los campos de tu esquema */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Talla Top</p>
                    <p className="font-medium">{item.topSize || "—"}</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Talla Bottom</p>
                    <p className="font-medium">{item.bottomSize || "—"}</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Vestido</p>
                    <p className="font-medium">{item.dressSize || "—"}</p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Calzado</p>
                    <p className="font-medium">{item.shoeSize || "—"}</p>
                  </div>
                </div>
                
                <div className="bg-primary/10 border border-primary/20 p-4 rounded-2xl flex gap-3 items-center">
                  <Info className="w-5 h-5 text-primary" />
                  <p className="text-sm text-primary/90 italic">Perfecto para tus outfits {item.preferredStyle || "casuales"}.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TARJETA NORMAL (LA QUE VES EN LA GALERÍA) */}
      <div
        onClick={onClick}
        className={`
          relative group rounded-2xl overflow-hidden bg-secondary/30 aspect-[3/4] 
          ${selectable ? "cursor-pointer" : ""}
          ${selected ? "ring-4 ring-primary ring-offset-2 ring-offset-background" : ""}
          transition-all duration-300
        `}
      >
        <img
          src={item.imageUrl}
          alt={`${item.color} ${item.category}`}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(true);
          }}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 cursor-zoom-in"
          loading="lazy"
        />

        {/* Gradiente y Textos al pasar el mouse */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
          <p className="text-white font-bold capitalize text-lg tracking-tight">
            {item.category}
          </p>
          <p className="text-white/70 text-sm capitalize">
            {item.color} • {item.style}
          </p>
        </div>

        {/* Botón Borrar */}
        {onDelete && !selectable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="absolute top-3 right-3 p-2 bg-black/50 text-white rounded-full backdrop-blur-md opacity-0 group-hover:opacity-100 hover:bg-destructive transition-all duration-200"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </>
  );
}