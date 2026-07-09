interface SummaryBarProps {
  newTotal: number;
}

export default function SummaryBar({ newTotal }: SummaryBarProps) {
  return (
    <div className="grid grid-cols-3 gap-4 mb-8">
      {/* New build total — real data */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          New build total
        </div>
        <div className="text-4xl font-mono text-white">
          ${newTotal.toLocaleString("en-US", { maximumFractionDigits: 0 })}
        </div>
      </div>

      {/* Used market total — placeholder */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Used market total
        </div>
        <div className="text-4xl font-mono text-neutral-600">—</div>
      </div>

      {/* Potential savings — placeholder, highlighted */}
      <div className="bg-neutral-900 border border-emerald-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Potential savings
        </div>
        <div className="text-4xl font-mono text-neutral-600">—</div>
      </div>
    </div>
  );
}