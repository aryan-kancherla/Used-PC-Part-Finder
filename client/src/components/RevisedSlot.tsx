import { useDroppable } from "@dnd-kit/core";
import type { RevisedSelection } from "../types";

interface RevisedSlotProps {
  partId: number;
  selection: RevisedSelection | undefined;
}

// Maps the raw tier string to a readable label for the tier badge
const tierLabels: Record<string, string> = {
  exact: "Exact match",
  spec_equivalent: "Spec equivalent",
};

// Turns a trust badge's signal + value into a readable pill label
function badgeLabel(signal: string, actual: number | boolean): string {
  if (signal === "seller_feedback_percent") {
    return `${actual}% positive feedback`;
  }
  if (signal === "seller_sales_count") {
    return `${actual} seller sales`;
  }
  if (signal === "has_return_policy") {
    return actual ? "Returns accepted" : "No returns";
  }
  if (signal === "seller_account_age_years") {
    return `${actual}y old account`;
  }
  return signal;
}

export default function RevisedSlot({ partId, selection }: RevisedSlotProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${partId}`,
    data: { partId },
  });

  // No selection yet (shouldn't happen if initialized correctly)
  if (selection === undefined) {
    return (
      <div
        ref={setNodeRef}
        className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-[180px] h-full flex items-center justify-center"
      >
        <span className="text-neutral-500 italic">Drop a card here</span>
      </div>
    );
  }

  const borderClass = isOver ? "border-emerald-500" : "border-neutral-800";

  // Render like UsedCard when source is "used"
  if (selection.source === "used") {
    return (
      <div
        ref={setNodeRef}
        className={`bg-neutral-900 border ${borderClass} rounded-xl p-5 min-h-[180px] h-full flex flex-col justify-between transition-colors`}
      >
        <div>
          <div className="h-12">
            <div className="flex items-center justify-between mb-2">
              <span className="text-neutral-600 text-xs">REVISED · USED</span>
              {selection.tier && (
                <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400">
                  {tierLabels[selection.tier] ?? selection.tier}
                </span>
              )}
            </div>
          </div>
          {selection.link ? (
            <a
              href={selection.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white font-medium hover:text-emerald-400 transition-colors block"
            >
              {selection.name}
            </a>
          ) : (
            <span className="text-white font-medium block">{selection.name}</span>
          )}
          {/* Trust badges */}
          {selection.trustBadges && selection.trustBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {selection.trustBadges.map((badge, i) => (
                <span
                  key={i}
                  className={
                    badge.passed
                      ? "text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400"
                      : "text-xs px-2 py-0.5 rounded bg-red-950 text-red-400"
                  }
                >
                  {badge.passed ? "✓" : "✗"} {badgeLabel(badge.signal, badge.actual)}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="mt-4 flex items-end justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono text-emerald-400">
              {selection.price !== null ? `$${selection.price.toFixed(2)}` : "—"}
            </span>
            {selection.savings !== null && selection.savings !== undefined && selection.savings > 0 && (
              <span className="text-emerald-500 text-sm">
                save ${selection.savings.toFixed(2)}
              </span>
            )}
          </div>
          {selection.riskFactors && selection.riskFactors.length > 0 && (
            <div className="relative group">
              <span className="text-amber-500/80 text-xs cursor-help border-b border-dotted border-amber-500/40">
                ⚠ {selection.riskFactors.length} things to check
              </span>
              <div className="absolute right-0 bottom-full mb-2 w-72 z-10
                              opacity-0 invisible group-hover:opacity-100 group-hover:visible
                              transition-opacity
                              bg-neutral-950 border border-amber-900/50 rounded-lg p-3 shadow-xl">
                <div className="text-amber-500 text-xs font-medium mb-2">
                  {selection.condition} · ask the seller
                </div>
                <ul className="text-neutral-300 text-xs space-y-1.5">
                  {selection.riskFactors.map((risk, i) => (
                    <li key={i}>
                      {risk.seller_question ?? risk.risk_description}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render like PartCard when source is "new"
  return (
    <div
      ref={setNodeRef}
      className={`bg-neutral-900 border ${borderClass} rounded-xl p-5 min-h-[180px] h-full flex flex-col justify-between transition-colors`}
    >
      <div>
        <div className="h-12">
          <div className="text-neutral-600 text-xs mb-2">REVISED · NEW</div>
        </div>
        {selection.link ? (
          <a
            href={selection.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-white font-medium hover:text-emerald-400 transition-colors block"
          >
            {selection.name}
          </a>
        ) : (
          <span className="text-white font-medium block">{selection.name}</span>
        )}
      </div>
      <div className="mt-4">
        <span className="text-2xl font-mono text-white">
          {selection.price !== null ? `$${selection.price.toFixed(2)}` : "—"}
        </span>
      </div>
    </div>
  );
}
