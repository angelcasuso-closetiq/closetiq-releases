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
      {/* MODAL */}
      {expanded && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Imagen */}
            <div className="relative w-full h-64 bg-gray-100">
              <img
                src={item.imageUrl}
                alt={item.category === "tops" ? "Top / Camiseta" : item.category === "bottoms" ? "Pantalón / Falda" : item.category === "dresses" ? "Vestido" : item.category === "outerwear" ? "Abrigo / Chaqueta" : item.category === "shoes" ? "Zapatos" : item.category === "accessories" ? "Accesorios" : item.category}
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setExpanded(false)}
                className="absolute top-3 right-3 p-2 bg-white/90 rounded-full shadow"
              >
                <X className="w-4 h-4 text-gray-700" />
              </button>
            </div>

            {/* Detalles */}
            <div className="p-5">
              <h2 className="text-xl font-bold capitalize text-gray-900 mb-1">
                {item.category === "tops" ? "Top / Camiseta" : item.category === "bottoms" ? "Pantalón / Falda" : item.category === "dresses" ? "Vestido" : item.category === "outerwear" ? "Abrigo / Chaqueta" : item.category === "shoes" ? "Zapatos" : item.category === "accessories" ? "Accesorios" : item.category}
              </h2>
              {item.color && (
                <p className="text-sm text-gray-500 capitalize mb-4">
                  {item.color} · {item.style || ""}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                {item.brand && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Marca</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {item.brand}
                    </p>
                  </div>
                )}
                {item.season && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Temporada</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {item.season}
                    </p>
                  </div>
                )}
                {item.pattern && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Patrón</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {item.pattern}
                    </p>
                  </div>
                )}
                {item.style && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Estilo</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {item.style}
                    </p>
                  </div>
                )}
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
          alt={`${item.color} ${item.category === "tops" ? "Top / Camiseta" : item.category === "bottoms" ? "Pantalón / Falda" : item.category === "dresses" ? "Vestido" : item.category === "outerwear" ? "Abrigo / Chaqueta" : item.category === "shoes" ? "Zapatos" : item.category === "accessories" ? "Accesorios" : item.category}`}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />

        {/* Info badge */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
          <p className="text-white text-xs font-semibold capitalize opacity-0 group-hover:opacity-100 transition-opacity">
            {item.color} · {item.category === "tops" ? "Top / Camiseta" : item.category === "bottoms" ? "Pantalón / Falda" : item.category === "dresses" ? "Vestido" : item.category === "outerwear" ? "Abrigo / Chaqueta" : item.category === "shoes" ? "Zapatos" : item.category === "accessories" ? "Accesorios" : item.category}
          </p>
        </div>

        {/* Botón zoom */}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(true);
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 bg-white/20 backdrop-blur-md rounded-full border border-white/30 hover:bg-white/40 transition-all"
          >
            <Maximize2 className="w-7 h-7 text-white" />
          </button>
        </div>

        {/* Checkmark */}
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

        {/* Borrar */}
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
