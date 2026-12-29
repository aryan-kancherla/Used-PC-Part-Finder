import React, { useState, useCallback } from 'react'
import type { BuildResponse, RevisedSelection } from "./types";
import { IconPlus, IconDownload } from "@tabler/icons-react";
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

  // CSV field escaper: wraps in quotes if field contains comma, quote, or newline; doubles internal quotes
  const escapeCsvField = (field: string | number | null | undefined): string => {
    if (field === null || field === undefined) {
      return "";
    }
    const stringValue = String(field);
    const needsQuotes = stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n");
    if (needsQuotes) {
      const escaped = stringValue.replace(/"/g, '""');
      return `"${escaped}"`;
    }
    return stringValue;
  };

  // Generate and download the revised build as a CSV file
  const downloadRevisedBuildCsv = () => {
    if (build === null) {
      return;
    }

    const rows: string[] = [];

    // Header row
    const headerRow = [
      escapeCsvField("Category"),
      escapeCsvField("Part"),
      escapeCsvField("Condition"),
      escapeCsvField("Price"),
      escapeCsvField("Link"),
    ];
    rows.push(headerRow.join(","));

    // Part rows - iterate in the same order as build.parts
    for (const part of build.parts) {
      const selection = revisedBuild[part.id];
      if (selection === undefined) {
        continue;
      }

      const category = part.type;
      const partName = selection.name;
      const condition = selection.source === "new" ? "New" : "Used";
      const price = selection.price !== null ? selection.price.toFixed(2) : "";
      const link = selection.link !== null ? selection.link : "";

      const partRow = [
        escapeCsvField(category),
        escapeCsvField(partName),
        escapeCsvField(condition),
        escapeCsvField(price),
        escapeCsvField(link),
      ];
      rows.push(partRow.join(","));
    }

    // Blank line before totals
    rows.push("");

    // Totals rows
    const newTotal = build.total_new_price;
    const savings = newTotal - revisedTotal;

    const revisedTotalRow = [
      escapeCsvField("Revised build total"),
      escapeCsvField(""),
      escapeCsvField(""),
      escapeCsvField(revisedTotal.toFixed(2)),
      escapeCsvField(""),
    ];
    rows.push(revisedTotalRow.join(","));

    const newTotalRow = [
      escapeCsvField("All-new total"),
      escapeCsvField(""),
      escapeCsvField(""),
      escapeCsvField(newTotal.toFixed(2)),
      escapeCsvField(""),
    ];
    rows.push(newTotalRow.join(","));

    const savingsRow = [
      escapeCsvField("Savings vs all-new"),
      escapeCsvField(""),
      escapeCsvField(""),
      escapeCsvField(savings.toFixed(2)),
      escapeCsvField(""),
    ];
    rows.push(savingsRow.join(","));

    // Build final CSV string with UTF-8 BOM for Excel compatibility
    const bom = "\uFEFF";
    const csvContent = bom + rows.join("\n");

    // Create blob and trigger download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hardware-hub-build.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
              <div className="flex items-center justify-between">
                <span>● Your revised build</span>
                <button
                  onClick={downloadRevisedBuildCsv}
                  title="Download CSV"
                  className="flex items-center gap-1 px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors"
                >
                  <IconDownload size={14} />
                  <span className="text-xs normal-case">CSV</span>
                </button>
              </div>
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