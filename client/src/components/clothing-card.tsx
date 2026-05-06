import { getClerkToken, getClerkUserId } from "@/lib/queryClient";

function authHeaders() {
  const token = getClerkToken();
  const userId = getClerkUserId();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(userId ? { "x-user-id": userId } : {}),
  };
}
import { Trash2, X, Maximize2, ZoomIn, Pencil, Check } from "lucide-react";
import { type Clothing } from "@shared/schema";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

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
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [displayName, setDisplayName] = useState((item as any).name || "");
  const [zoomed, setZoomed] = useState(false);
  const [scale, setScale] = useState(1);
  const [editing, setEditing] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    category: item.category || "",
    color: item.color || "",
    brand: item.brand || "",
    season: item.season || "",
    style: item.style || "",
    pattern: item.pattern || "",
    quantity: String((item as any).quantity || 1),
    fabric: (item as any).fabric || "",
    category2: (item as any).category2 || "",
    name: (item as any).name || "",
  });
  const detectedType = (item as any).detectedType;

  const categoryLabel =
    detectedType ||
    (item.category === "tops"
      ? "Top / Camiseta"
      : item.category === "bottoms"
        ? "Pantalón / Falda"
        : item.category === "dresses"
          ? "Vestido"
          : item.category === "outerwear"
            ? "Abrigo / Chaqueta"
            : item.category === "shoes"
              ? "Zapatos"
              : item.category === "accessories"
                ? "Accesorios"
                : item.category);

  const handleImageClick = () => {
    setZoomed(true);
    setScale(1);
  };

  const toggleZoom = () => {
    setScale((prev) => (prev === 1 ? 2.5 : 1));
  };

  return (
    <>
      {/* VISOR DE IMAGEN CON ZOOM */}
      {zoomed && (
        <div
          className="fixed inset-0 z-[200] bg-black flex items-center justify-center"
          onClick={() => {
            if (scale === 1) setZoomed(false);
          }}
        >
          <button
            onClick={() => setZoomed(false)}
            className="absolute top-4 right-4 p-2 bg-white/20 rounded-full z-10"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          <button
            onClick={toggleZoom}
            className="absolute bottom-6 right-6 p-3 bg-white/20 rounded-full z-10"
          >
            <ZoomIn className="w-5 h-5 text-white" />
          </button>

          <p className="absolute bottom-6 left-6 text-white/50 text-xs">
            {scale === 1 ? "Toca 🔍 para hacer zoom" : "Toca 🔍 para alejar"}
          </p>

          <div
            className="w-full h-full flex items-center justify-center overflow-hidden cursor-zoom-in"
            onClick={(e) => {
              e.stopPropagation();
              toggleZoom();
            }}
          >
            <img
              src={item.imageUrl}
              alt={categoryLabel}
              style={{
                transform: `scale(${scale})`,
                transition: "transform 0.3s ease",
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL DE DETALLES */}
      {expanded && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6"
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Imagen clickeable */}
            <div
              className="relative w-full h-64 bg-gray-100 cursor-zoom-in"
              onClick={handleImageClick}
            >
              <img
                src={item.imageUrl}
                alt={categoryLabel}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/0 hover:bg-black/10 transition-colors flex items-center justify-center">
                <div className="opacity-0 hover:opacity-100 transition-opacity bg-black/40 rounded-full p-3">
                  <ZoomIn className="w-6 h-6 text-white" />
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(false);
                }}
                className="absolute top-3 right-3 p-2 bg-white/90 rounded-full shadow"
              >
                <X className="w-4 h-4 text-gray-700" />
              </button>
              <span className="absolute bottom-3 left-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                Toca para ver en grande
              </span>
            </div>

            {/* Detalles */}
            <div className="p-5">
              {editingName ? (
                <div className="flex gap-2 items-center mb-1">
                  <input
                    className="text-xl font-bold border-b-2 border-primary outline-none bg-transparent w-full capitalize text-gray-900"
                    value={nameValue}
                    onChange={e => setNameValue(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/clothes/" + item.id, {
                        method: "PUT",
                        headers: {"Content-Type": "application/json", ...authHeaders()},
                        body: JSON.stringify({ name: nameValue }),
                      });
                      queryClient.invalidateQueries({ queryKey: ["/api/clothes"] });
                      setDisplayName(nameValue);
                      setEditingName(false);
                    }}
                    className="shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-1 cursor-pointer" onClick={() => setEditingName(true)}>
                  <h2 className="text-xl font-bold capitalize text-gray-900">
                    {displayName || categoryLabel}
                  </h2>
                  <Pencil className="w-3.5 h-3.5 text-gray-400" />
                </div>
              )}
              {item.color && (
                <p className="text-sm text-gray-500 capitalize mb-4">
                  {item.color}
                  {item.style ? ` · ${item.style}` : ""}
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
                {(item as any).fabric && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Tela</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {(item as any).fabric}
                    </p>
                  </div>
                )}
                {(item as any).quantity > 1 && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Cantidad</p>
                    <p className="text-sm font-semibold text-gray-800">
                      {(item as any).quantity}
                    </p>
                  </div>
                )}
                {(item as any).category2 && (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Categoría 2</p>
                    <p className="text-sm font-semibold capitalize text-gray-800">
                      {(item as any).category2}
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
          alt={`${item.color} ${categoryLabel}`}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />

        {/* Info badge */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
          <p className="text-white text-xs font-semibold capitalize opacity-0 group-hover:opacity-100 transition-opacity">
            {item.color} · {categoryLabel}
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

        {/* Editar */}
        {onDelete && !selectable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditForm({
                category: item.category || "",
                color: item.color || "",
                brand: item.brand || "",
                season: item.season || "",
                style: item.style || "",
                pattern: item.pattern || "",
              });
              setEditing(true);
            }}
            className="absolute top-3 left-3 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 hover:bg-primary transition-all"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        {/* Editar */}
        {onDelete && !selectable && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditForm({
                category: item.category || "",
                color: item.color || "",
                brand: item.brand || "",
                season: item.season || "",
                style: item.style || "",
                pattern: item.pattern || "",
              });
              setEditing(true);
            }}
            className="absolute top-3 left-3 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 hover:bg-primary transition-all"
          >
            <Pencil className="w-4 h-4" />
          </button>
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
      {editing && (
        <div
          className="fixed inset-0 z-[150] flex items-end justify-center bg-black/70"
          onClick={() => setEditing(false)}
        >
          <div
            className="bg-background rounded-t-3xl w-full max-w-md p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold">Editar prenda</h3>
              <button type="button" onClick={() => setEditing(false)} className="p-2 rounded-full bg-secondary">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Nombre de la prenda</label>
              <input value={editForm.name || ""} onChange={e => setEditForm(p => ({...p, name: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm" placeholder="Ej: Blazer rojo favorito" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Categoria</label>
              <select value={editForm.category} onChange={e => setEditForm(p => ({...p, category: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {["polos","blusas","casacas","abrigos","pantalones","shorts","faldas","vestidos","deportivo","lenceria","zapatos","accesorios","fiesta"].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Categoría 2 (opcional)</label>
              <select value={editForm.category2} onChange={e => setEditForm(p => ({...p, category2: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {["","polos","blusas","casacas","abrigos","pantalones","shorts","faldas","vestidos","deportivo","lenceria","zapatos","accesorios","playa","nieve","fiesta"].map(o => <option key={o} value={o}>{o || "-- Sin segunda categoría --"}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Color</label>
              <input value={editForm.color} onChange={e => setEditForm(p => ({...p, color: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm" placeholder="Color" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Marca</label>
              <input value={editForm.brand} onChange={e => setEditForm(p => ({...p, brand: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm" placeholder="Marca" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Temporada</label>
              <select value={editForm.season} onChange={e => setEditForm(p => ({...p, season: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {[["all","Todas las estaciones"],["spring","Primavera"],["summer","Verano"],["fall","Otoño"],["winter","Invierno"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Estilo</label>
              <select value={editForm.style} onChange={e => setEditForm(p => ({...p, style: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {["casual","formal","sport","evening","work","party"].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Patron</label>
              <select value={editForm.pattern} onChange={e => setEditForm(p => ({...p, pattern: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {["solid","stripes","floral","denim","plaid","checkered","graphic","animal"].map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Cantidad</label>
              <input type="number" min="1" max="99" value={editForm.quantity} onChange={e => setEditForm(p => ({...p, quantity: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tipo de tela</label>
              <select value={editForm.fabric} onChange={e => setEditForm(p => ({...p, fabric: e.target.value}))} className="w-full px-3 py-2 rounded-xl border border-border bg-background text-sm">
                {["","algodon","poliester","seda","lino","lana","denim","cuero","encaje","terciopelo","modal","viscosa","lycra"].map(o => <option key={o} value={o}>{o || "-- Sin especificar --"}</option>)}
              </select>
            </div>
            <button
              type="button"
              disabled={editSaving}
              onClick={async () => {
                setEditSaving(true);
                try {
                  await fetch("/api/clothes/" + item.id, {
                    method: "PUT",
                    headers: {"Content-Type": "application/json", ...authHeaders()},
                    body: JSON.stringify({...editForm, name: editForm.name || null, quantity: parseInt(editForm.quantity) || 1, fabric: editForm.fabric || null, category2: editForm.category2 || null}),
                  });
                  setEditing(false);
                  queryClient.invalidateQueries({ queryKey: ["/api/clothes"] });
                } catch (err) {
                  alert("Error guardando");
                } finally {
                  setEditSaving(false);
                }
              }}
              className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-semibold flex items-center justify-center gap-2"
            >
              {editSaving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </div>
      )}
    </>

  );
}
