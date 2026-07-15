import { useState, useEffect } from "react";
import type { UsedListing } from "../types";

interface UsedCardProps {
  buildId: number;
  partId: number;
}

export default function UsedCard({ buildId, partId }: UsedCardProps) {
  const [listings, setListings] = useState<UsedListing[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchListings = async() => {
      try {
        const response = await fetch(`http://localhost:8000/builds/${buildId}/parts/${partId}/listings`);
        const data = await response.json();
        console.log("Listings data:", data);
        setListings(data);
        setLoading(false);
      } catch (err) {
        console.error(err)
        setLoading(false)
      }
    };

    fetchListings()
  }, [buildId, partId]);

  // UI for if the GET request is still running
  if (loading) {
    return (
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex items-center justify-center">
        <div className="text-neutral-600 text-sm italic">
          Searching used market...
        </div>
      </div>
    );
  }

  // UI for if the GET request returned nothing
  if (!listings || listings.length === 0) {
    return (
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex items-center justify-center">
        <div className="text-neutral-600 text-sm italic">
          No used listings found
        </div>
      </div>
    );
  }

  // UI for showing the best listing (currently defauled to the first one returned)
  const best = listings[0];

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 min-h-45 flex flex-col justify-between">
      <div>
        <div className="text-neutral-600 text-xs mb-2">BEST USED</div>
        <a
          href={best.item_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-white font-medium hover:text-emerald-400 transition-colors block"
        >
          {best.title}
        </a>
        <div className="text-neutral-500 text-xs mt-1">{best.condition}</div>
      </div>

      <div className="mt-4">
        <span className="text-2xl font-mono text-emerald-400">
          ${best.price.toFixed(2)}
        </span>
        {listings.length > 1 && (
          <span className="text-neutral-500 text-xs ml-2">
            +{listings.length - 1} more
          </span>
        )}
      </div>
    </div>
  );
}