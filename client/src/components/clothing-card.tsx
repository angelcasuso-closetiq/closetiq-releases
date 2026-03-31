import { Trash2, X, Maximize2 } from "lucide-react";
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
      {/* MODAL DE ZOOM Y DETALLES */}
      {expanded && (
        <div
          className="fixed inset-0 bg-black/95 flex items-end md:items-center justify-center z-[100]"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-zinc-900 border border-white/10 rounded-t-3xl md:rounded-3xl w-full md:max-w-2xl shadow-2xl overflow-y-auto max-h-screen"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Imagen */}
            <div className="relative w-full h-44 bg-black flex items-center justify-center">
              <img
                src={item.imageUrl}
                alt={item.category}
                className="h-full w-full object-contain"
              />
              <button
                onClick={() => setExpanded(false)}
                className="absolute top-3 right-3 p-2 bg-black/60 text-white rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Detalles */}
            <div className="p-6 text-white">
              <h2 className="text-2xl font-bold capitalize mb-1">
                {item.category}
              </h2>
              <p className="text-primary font-medium text-base capitalize mb-4">
                {item.color} • {item.style || "Estilo libre"}
              </p>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/5 p-3 rounded-xl">
                  <p className="text-xs text-white/40 mb-1">Temporada</p>
                  <p className="font-medium text-sm capitalize">
                    {item.season || "-"}
                  </p>
                </div>
                <div className="bg-white/5 p-3 rounded-xl">
                  <p className="text-xs text-white/40 mb-1">Patrón</p>
                  <p className="font-medium text-sm capitalize">
                    {item.pattern || "-"}
                  </p>
                </div>
                <div className="bg-white/5 p-3 rounded-xl">
                  <p className="text-xs text-white/40 mb-1">Marca</p>
                  <p className="font-medium text-sm capitalize">
                    {item.brand || "-"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TARJETA */}
      <div
        onClick={onClick}
        className={`
          relative group rounded-2xl overflow-hidden bg-secondary/30 aspect-[3/4] 
          ${selectable ? "cursor-pointer" : ""}
          ${selected ? "ring-4 ring-primary ring-offset-2 ring-offset-background scale-[0.98]" : ""}
          transition-all duration-300
        `}
      >
        <img
          src={
            item.imageUrl
              ? item.imageUrl.startsWith("http")
                ? item.imageUrl
                : `https://style-assistant.replit.app${item.imageUrl}`
              : ""
          }
          alt={`${item.color} ${item.category}`}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />

        {/* Info badge en la parte inferior */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <p className="text-white text-xs font-semibold capitalize">
            {item.color} · {item.category}
          </p>
        </div>

        {/* Botón zoom */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(true);
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 bg-white/20 backdrop-blur-md rounded-full border border-white/30 hover:bg-white/40 transition-all"
          >
            <Maximize2 className="w-8 h-8 text-white" />
          </button>
        </div>

        {/* Checkmark selección */}
        {selected && (
          <div className="absolute top-3 left-3 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center shadow-lg z-10">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={4}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}

        {/* Botón borrar */}
        {onDelete && !selectable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(item.id);
            }}
            className="absolute top-3 right-3 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 hover:bg-destructive transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </>
  );
}
