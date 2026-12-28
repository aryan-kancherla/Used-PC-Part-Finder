import React, { useState, useCallback } from 'react'
import type { BuildResponse, RevisedSelection } from "./types";
import { IconPlus } from "@tabler/icons-react";
import { DndContext, DragOverlay, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent, DragStartEvent } from "@dnd-kit/core";
import PartCard from "./components/PartCard";
import UsedCard from "./components/UsedCard";
import SummaryBar from "./components/SummaryBar";
import RevisedSlot from "./components/RevisedSlot";
import PCPPInput from "./components/PCPPInput";
import './App.css'
function App() {
  // for this code, "text" is a variable and setText is a function to set the value of "text"
  const [text, setText] = useState("")
  const [build, setBuild] = useState<BuildResponse | null>(null)
  const [usedPrices, setUsedPrices] = useState<Record<number, number>>({})
  const [error, setError] = useState<string | null>(null)
  const [revisedBuild, setRevisedBuild] = useState<Record<number, RevisedSelection>>({})
  const [activeDrag, setActiveDrag] = useState<RevisedSelection | null>(null)

  // DnD sensors - distance: 8 means 8px drag before activation, so clicks on links still work
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const dragData = event.active.data.current as RevisedSelection;
    setActiveDrag(dragData);
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDrag(null);

    if (over === null) {
      return;
    }

    const draggedData = active.data.current as RevisedSelection;
    const slotPartId = over.data.current?.partId as number;

    // Only accept if dragged card's partId matches slot's partId
    if (draggedData.partId !== slotPartId) {
      return;
    }

    setRevisedBuild((prev) => ({
      ...prev,
      [slotPartId]: draggedData,
    }));
  }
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
      // Initialize revised build with all parts set to "new"
      const initialRevised: Record<number, RevisedSelection> = {};
      for (const part of data.parts) {
        initialRevised[part.id] = {
          partId: part.id,
          source: "new",
          name: part.name,
          price: part.new_price,
          link: part.product_url,
        };
      }
      setRevisedBuild(initialRevised);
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
    setRevisedBuild({})
  }
  // Called by each UsedCard when it finds its best price - stores it keyed by part id
  const handleUsedPrice = useCallback((partId: number, price: number) => {
    setUsedPrices((prev) => ({ ...prev, [partId]: price }))
  }, [])
  // Sum up all the reported used prices for the summary bar
  const usedTotal = Object.values(usedPrices).reduce((sum, p) => sum + p, 0)
  const hasUsedPrices = Object.keys(usedPrices).length > 0

  // Sum up all revised build prices
  let revisedTotal = 0;
  for (const partId of Object.keys(revisedBuild)) {
    const selection = revisedBuild[Number(partId)];
    if (selection.price !== null) {
      revisedTotal = revisedTotal + selection.price;
    }
  }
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
              revisedTotal={revisedTotal}
            />
            <div className="grid grid-cols-3 gap-6 mb-2 text-neutral-500 text-xs uppercase tracking-wider">
              <div>● Current build (new)</div>
              <div>● Best used matches</div>
              <div>● Your revised build</div>
            </div>
            <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
              <div className="grid grid-cols-3 gap-x-6 gap-y-3">
                {build.parts.map((part) => (
                  <React.Fragment key={part.id}>
                    <PartCard part={part} dragId={`new-${part.id}`} />
                    <UsedCard
                      buildId={build.build_id}
                      partId={part.id}
                      newPrice={part.new_price}
                      onBestPrice={handleUsedPrice}
                      dragId={`used-${part.id}`}
                    />
                    <RevisedSlot
                      partId={part.id}
                      selection={revisedBuild[part.id]}
                    />
                  </React.Fragment>
                ))}
              </div>
              <DragOverlay>
                {activeDrag ? (
                  <div className="bg-neutral-900 border-2 border-emerald-500 rounded-xl p-5 shadow-2xl shadow-emerald-500/20 w-80">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                        activeDrag.source === "used"
                          ? "bg-emerald-950 text-emerald-400"
                          : "bg-neutral-800 text-neutral-300"
                      }`}>
                        {activeDrag.source === "used" ? "USED" : "NEW"}
                      </span>
                      {activeDrag.tier && (
                        <span className="text-xs bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded">
                          {activeDrag.tier}
                        </span>
                      )}
                    </div>
                    <div className="text-white font-medium line-clamp-2 mb-3">
                      {activeDrag.name}
                    </div>
                    <div className={`text-2xl font-mono ${
                      activeDrag.source === "used" ? "text-emerald-400" : "text-white"
                    }`}>
                      {activeDrag.price !== null ? `$${activeDrag.price.toFixed(2)}` : "—"}
                    </div>
                  </div>
                ) : null}
              </DragOverlay>
            </DndContext>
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