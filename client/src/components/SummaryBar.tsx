interface SummaryBarProps {
  newTotal: number;
  usedTotal: number | null;
}

export default function SummaryBar({ newTotal, usedTotal }: SummaryBarProps) {
  // savings is only known once we have a used total to compare against
  const savings = usedTotal !== null ? newTotal - usedTotal : null;

  // formats a number as a dollar amount with no decimals (e.g. $1,901)
  const fmt = (n: number) =>
    `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

  return (
    <div className="grid grid-cols-3 gap-4 mb-8">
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

      {/* Potential savings — highlighted */}
      <div className="bg-neutral-900 border border-emerald-800 rounded-xl p-6 text-center">
        <div className="text-neutral-500 text-xs uppercase tracking-wider mb-3">
          Potential savings
        </div>
        <div className="text-4xl font-mono text-emerald-400">
          {savings !== null ? fmt(savings) : "—"}
        </div>
      </div>
    </div>
  );
}