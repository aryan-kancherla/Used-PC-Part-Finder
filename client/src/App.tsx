import React, { useState, useCallback } from 'react'
import type { BuildResponse } from "./types";
import { IconPlus } from "@tabler/icons-react";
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
  const [error, setError] = useState<string | null>(null)
  const handleSubmit = async () => {
    setError(null)  
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/builds`, {
        method: "POST",
        headers: { "Content-Type": "application/json"},
        body: JSON.stringify({ raw_text: text}),
      });
      if (!response.ok) {
        if (response.status === 400) {
          const errorData = await response.json().catch(() => null);
          const detail = errorData?.detail || "No parts found";

          if (detail.includes("private")) {
            throw new Error("This build appears to be private or empty. Make it public on PCPartPicker, or paste the markdown instead.");
          }

          throw new Error("That doesn't look like a valid PCPartPicker list or URL. Check the format and try again.");
        }
        if (response.status === 502) {
          throw new Error("Couldn't reach PCPartPicker right now. Please try pasting the markdown instead.");
        }
        if (response.status === 503) {
          throw new Error("PCPartPicker is blocking our request. Please paste the markdown instead.");
        }
        throw new Error("Something went wrong on our end. Please try again in a moment.");
      }
      const data = await response.json();
      setBuild(data)
      setUsedPrices({})  
      console.log("Build response:", data);
    } catch(err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again."
      setError(message)
      console.error("Error:", err);
    }
  };
  // Resets everything to go back to a fresh input screen
  const startNewBuild = () => {
    setBuild(null)
    setText("")          
    setUsedPrices({})     
    setError(null)        
  }
  // Called by each UsedCard when it finds its best price - stores it keyed by part id
  const handleUsedPrice = useCallback((partId: number, price: number) => {
    setUsedPrices((prev) => ({ ...prev, [partId]: price }))
  }, [])
  // Sum up all the reported used prices for the summary bar
  const usedTotal = Object.values(usedPrices).reduce((sum, p) => sum + p, 0)
  const hasUsedPrices = Object.keys(usedPrices).length > 0
  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <header className="px-8 py-6">
        <h1
          onClick={startNewBuild}
          className="text-emerald-500 text-xl font-semibold cursor-pointer inline-block hover:text-emerald-400 transition-colors"
        >
          Hardware Hub
        </h1>
      </header>
      {/* Main content */}
      <div className="max-w-6xl mx-auto px-8">
        {build ? (
          <div>
            <SummaryBar
              newTotal={build.total_new_price}
              usedTotal={hasUsedPrices ? usedTotal : null}
            />
            <div className="grid grid-cols-2 gap-6 mb-2 text-neutral-500 text-xs uppercase tracking-wider">
              <div>● Current build (new)</div>
              <div>● Best used matches</div>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {build.parts.map((part) => (
                <React.Fragment key={part.id}>
                  <PartCard part={part} />
                  <UsedCard
                    buildId={build.build_id}
                    partId={part.id}
                    newPrice={part.new_price}
                    onBestPrice={handleUsedPrice}
                  />
                </React.Fragment>
              ))}
            </div>
            <button
              onClick={startNewBuild}
              title="New build"
              className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-emerald-600 text-white
                         flex items-center justify-center shadow-lg
                         hover:bg-emerald-500 transition-colors z-20"
            >
              <IconPlus size={24} />
            </button>
          </div>
        ) : (
          <div className="flex items-start justify-center pt-16 min-h-[calc(100vh-6rem)]">
            <PCPPInput
              text={text}
              onTextChange={setText}
              onSubmit={handleSubmit}
              error={error}
            />
          </div>
        )}
      </div>
    </div>
  );
}
export default App;