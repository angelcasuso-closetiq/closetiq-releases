import { Trash2 } from "lucide-react";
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
      {expanded && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50"
          onClick={() => setExpanded(false)}
        >
          <img
            src={item.imageUrl}
            className="max-h-[90%] max-w-[90%] object-contain hover:scale-150 transition-transform duration-300 cursor-zoom-out"
          />
        </div>
      )}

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

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <p className="text-white font-medium capitalize truncate">
            {item.brand || item.category}
          </p>
          <p className="text-white/80 text-xs capitalize">
            {item.color} • {item.style}
          </p>
        </div>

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

        {selectable && selected && (
          <div className="absolute top-3 right-3 w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center shadow-lg">
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}
      </div>
    </>
  );
}
