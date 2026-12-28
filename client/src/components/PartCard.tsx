import { useDraggable } from "@dnd-kit/core";
import type { Part, RevisedSelection } from "../types";

interface PartCardProps {
  part: Part;
  dragId: string;
}

export default function PartCard({ part, dragId }: PartCardProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    data: {
      partId: part.id,
      source: "new",
      name: part.name,
      price: part.new_price,
      link: part.product_url,
    } as RevisedSelection,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-[180px] flex flex-col justify-between h-full ${isDragging ? "opacity-50" : ""}`}
      style={{ cursor: "grab" }}
    >
      <div>
        <div className="h-12">
          <div className="text-neutral-500 text-xs uppercase tracking-wider mb-2">
            {part.type}
          </div>
          <div className="text-neutral-600 text-xs mb-2">NEW</div>
        </div>
        
        {part.product_url ? (
  
          <a href={part.product_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white font-medium hover:text-emerald-400 transition-colors block">
            {part.name}
          </a>
        ) : (
          <span className="text-white font-medium block">
            {part.name}
          </span>
        )}
      </div>
      {part.new_price !== null && (
        <div className="mt-4">
          <span className="text-2xl font-mono text-white">
            ${part.new_price.toFixed(2)}
          </span>
          {part.merchant && (
            <span className="text-neutral-500 text-xs ml-2">{part.merchant}</span>
          )}
        </div>
      )}
    </div>
  );
}