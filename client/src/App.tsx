import { useState , useCallback} from 'react'
import type {BuildResponse} from "./types";
import PartCard from "./components/PartCard";
import UsedCard from "./components/UsedCard";
import SummaryBar from "./components/SummaryBar";
import PCPPInput from "./components/PCPPInput";

import './App.css'

function App() {

  // for this code, "text" is a variable and setText is a function to set the value of "text"
  const [text, setText] = useState("")
  const [build, setBuild] = useState<BuildResponse | null>(null)
  const [usedPrices, setUsedPrices] = useState<Record<number, number>>({})
  

  const handleSubmit = async () => {
    try {
      const response = await fetch("http://localhost:8000/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({ raw_text: text}),
      });

      if (!response.ok) {
        throw new Error("Failed to parse build")
      }

      const data = await response.json();
      setBuild(data)
      setUsedPrices({})  // reset collected used prices when a new build is submitted
      console.log("Build response:", data);
    } catch(err) {
      console.error("Error:", err);
    }
  };

  // Called by each UsedCard when it finds its best price - stores it keyed by part id
  const handleUsedPrice = useCallback((partId: number, price: number) => {
  setUsedPrices((prev) => ({ ...prev, [partId]: price }))
}, [])

  // Sum up all the reported used prices for the summary bar
  const usedTotal = Object.values(usedPrices).reduce((sum, p) => sum + p, 0)
  const hasUsedPrices = Object.keys(usedPrices).length > 0

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* Header — full width, sits at page top-left */}
      <header className="px-8 py-6">
        <h1
          onClick={() => setBuild(null)}
          className="text-emerald-500 text-xl font-semibold cursor-pointer inline-block hover:text-emerald-400 transition-colors"
        >
          Hardware Hub
        </h1>
      </header>

      {/* Main content */}
      <div className="max-w-6xl mx-auto px-8">
        {build ? (
          <div>
            <button
              onClick={() => setBuild(null)}
              className="text-neutral-400 hover:text-white text-sm mb-6"
            >
              ← New build
            </button>

            <SummaryBar
              newTotal={build.total_new_price}
              usedTotal={hasUsedPrices ? usedTotal : null}
            />

            {/* Section labels above the two columns */}
            <div className="grid grid-cols-2 gap-6 mb-2 text-neutral-500 text-xs uppercase tracking-wider">
              <div>● Current build (new)</div>
              <div>● Best used matches</div>
            </div>

            {/* Two columns of independent cards */}
            <div className="grid grid-cols-2 gap-6">
              <div className="flex flex-col gap-3">
                {build.parts.map((part) => (
                  <PartCard key={part.id} part={part} />
                ))}
              </div>

              <div className="flex flex-col gap-3">
                {build.parts.map((part) => (
                  <UsedCard
                    key={part.id}
                    buildId={build.build_id}
                    partId={part.id}
                    newPrice={part.new_price}
                    onBestPrice={handleUsedPrice}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-center pt-16 min-h-[calc(100vh-6rem)]">
            <PCPPInput
              text={text}
              onTextChange={setText}
              onSubmit={handleSubmit}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;