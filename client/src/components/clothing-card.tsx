import { Trash2, X, Info, Maximize2 } from "lucide-react";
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
          className="fixed inset-0 bg-black/95 flex items-center justify-center z-[100] p-4 md:p-10"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-zinc-900 border border-white/10 rounded-3xl overflow-hidden max-w-5xl w-full flex flex-col md:flex-row shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full md:w-2/3 bg-black flex items-center justify-center p-2 max-h-64 md:max-h-full">
              <img
                src={item.imageUrl}
                className="max-h-[70vh] object-contain"
              />
            </div>

            <div className="md:w-1/3 p-8 text-white flex flex-col gap-6 relative">
              <button
                onClick={() => setExpanded(false)}
                className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-white/50" />
              </button>

              <div>
                <h2 className="text-xl md:text-3xl font-bold capitalize mb-1">
                  {item.category}
                </h2>
                <p className="text-primary font-medium text-lg capitalize">
                  {item.color} • {item.style || "Estilo Libre"}
                </p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-6">
                <h3 className="text-sm uppercase tracking-widest text-white/40 font-semibold">
                  Especificaciones
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Talla Top</p>
                    <p className="font-medium">
                      {(item as any).topSize || "-"}
                    </p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Talla Bottom</p>
                    <p className="font-medium">
                      {(item as any).bottomSize || "-"}
                    </p>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl">
                    <p className="text-xs text-white/40 mb-1">Calzado</p>
                    <p className="font-medium">
                      {(item as any).shoeSize || "-"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TARJETA (INTERFAZ DE USUARIO) */}
      <div
        onClick={onClick} // ESTO ES LO QUE SELECCIONA LA PRENDA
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

        {/* CAPA SUPERIOR: ICONOS Y TEXTO */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {/* BOTÓN DE ZOOM (UN ICONO APARTE PARA QUE NO CHOQUE CON LA SELECCIÓN) */}
          <button
            onClick={(e) => {
              e.stopPropagation(); // IMPORTANTE: Evita que el clic seleccione la prenda
              setExpanded(true); // Abre el zoom
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 bg-white/20 backdrop-blur-md rounded-full border border-white/30 hover:bg-white/40 transition-all transform hover:scale-110"
          >
            <Maximize2 className="w-8 h-8 text-white" />
          </button>
        </div>

        {/* Indicador visual de selección (Checkmark) */}
        {selected && (
          <div className="absolute top-3 left-3 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center shadow-lg z-10 animate-in zoom-in-50">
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

        {/* Botón Borrar */}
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
