interface SummaryBarProps {
  newTotal: number;
  usedTotal: number | null;
  revisedTotal: number;
}

export default function SummaryBar({ newTotal, usedTotal, revisedTotal }: SummaryBarProps) {
  // savings calculations
  const usedSavings = usedTotal !== null ? newTotal - usedTotal : null;
  const revisedSavings = newTotal - revisedTotal;

  // formats a number as a dollar amount with no decimals (e.g. $1,901)
  const fmt = (n: number) =>
    `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

  return (
    <div className="grid grid-cols-5 gap-4 mb-8">
      {/* New build total — real data */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          New build total
        </div>
        <div className="text-4xl font-mono text-white">{fmt(newTotal)}</div>
      </div>

      {/* Used market total — fills in as cards report their prices */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Used market total
        </div>
        <div className="text-4xl font-mono text-emerald-400">
          {usedTotal !== null ? fmt(usedTotal) : "—"}
        </div>
      </div>

      {/* Used build savings — new vs all-used */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Used build savings
        </div>
        <div className="text-4xl font-mono text-emerald-400">
          {usedSavings !== null && usedSavings > 0 ? fmt(usedSavings) : "—"}
        </div>
      </div>

      {/* Your revised build */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Your revised build
        </div>
        <div className="text-4xl font-mono text-emerald-400">
          {fmt(revisedTotal)}
        </div>
      </div>

      {/* Savings — revised vs new, highlighted */}
      <div className="bg-neutral-900 border border-emerald-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Your savings
        </div>
        <div className="text-4xl font-mono text-emerald-400">
          {revisedSavings > 0 ? fmt(revisedSavings) : "—"}
        </div>
      </div>
    </div>
  );
}