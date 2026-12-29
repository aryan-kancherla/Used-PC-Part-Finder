import { useState, useEffect } from "react";
import { useDraggable } from "@dnd-kit/core";
import type { PartListingsResponse, RevisedSelection } from "../types";

interface UsedCardProps {
  buildId: number;
  partId: number;
  newPrice: number | null;
  onBestPrice: (partId: number, price: number) => void;
  dragId: string;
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
export default function UsedCard({ buildId, partId, newPrice, onBestPrice, dragId }: UsedCardProps) {
  const [data, setData] = useState<PartListingsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Get the best listing for drag data (if available)
  const best = data && data.listings.length > 0 ? data.listings[0] : null;
  const usedPrice = best ? best.listing.price : 0;
  const savings = best && newPrice !== null ? newPrice - usedPrice : null;

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    data: best && data ? {
      partId: partId,
      source: "used",
      name: best.listing.title,
      price: best.listing.price,
      link: best.listing.item_url,
      tier: best.match.tier,
      condition: best.listing.condition,
      trustBadges: best.trust.badges,
      savings: savings,
      riskFactors: data.risk_factors,
    } as RevisedSelection : undefined,
    disabled: !best,  // disabled in loading/empty states
  });
  useEffect(() => {
    let active = true;
    const fetchListings = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/builds/${buildId}/parts/${partId}/listings`
        );
        const result = await response.json();
        if (active == true) {
          setData(result);
          setLoading(false);
        }
        
      } catch (err) {
        console.error(err);
        if (active) {
          setLoading(false);
        }
      }
    };
    fetchListings();
    return () => {
      active = false;
    };
  }, [buildId, partId]);
  useEffect(() => {
    if (data && data.listings.length > 0) {
      onBestPrice(partId, data.listings[0].listing.price);
    }
  }, [data, partId, onBestPrice]);
  if (loading) {
    return (
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex items-center justify-center h-full">
        <div className="text-neutral-600 text-sm italic">
          Searching used market...
        </div>
      </div>
    );
  }
  if (!data || data.listings.length === 0 || !best) {
    return (
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex items-center justify-center h-full">
        <div className="text-neutral-600 text-sm italic">
          No used listings found
        </div>
      </div>
    );
  }
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex flex-col justify-between h-full ${isDragging ? "opacity-50" : ""}`}
      style={{ cursor: "grab" }}
    >
      <div>
        <div className="h-12">
          <div className="flex items-center justify-between mb-2">
            <span className="text-neutral-600 text-xs">BEST USED</span>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-950 text-emerald-400">
              {tierLabels[best.match.tier] ?? best.match.tier}
            </span>
          </div>
        </div>
        <a
          href={best.listing.item_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-white font-medium hover:text-emerald-400 transition-colors block"
        >
          {best.listing.title}
        </a>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {best.trust.badges.map((badge, i) => (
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
      </div>
      <div className="mt-4 flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-mono text-emerald-400">
            ${usedPrice.toFixed(2)}
          </span>
          {savings !== null && savings > 0 && (
            <span className="text-emerald-500 text-sm">
              save ${savings.toFixed(2)}
            </span>
          )}
        </div>
        {data.risk_factors.length > 0 && (
          <div className="relative group">
            <span className="text-amber-500/80 text-xs cursor-help border-b border-dotted border-amber-500/40">
              ⚠ {data.risk_factors.length} things to check
            </span>
            <div className="absolute right-0 bottom-full mb-2 w-72 z-10
                            opacity-0 invisible group-hover:opacity-100 group-hover:visible
                            transition-opacity
                            bg-neutral-950 border border-amber-900/50 rounded-lg p-3 shadow-xl">
              <div className="text-amber-500 text-xs font-medium mb-2">
                {best.listing.condition} · ask the seller
              </div>
              <ul className="text-neutral-300 text-xs space-y-1.5">
                {data.risk_factors.map((risk, i) => (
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