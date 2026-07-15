import { useState } from 'react'
import type {BuildResponse} from "./types";
import PartCard from "./components/PartCard";
import UsedCard from "./components/UsedCard";
import SummaryBar from "./components/SummaryBar";
import PCPPInput from "./components/PCPPInput";
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

function App() {

  // for this code, "text" is a variable and setText is a function to set the value of "text"
  const [text, setText] = useState("")
  const [build, setBuild] = useState<BuildResponse | null>(null)

  // Submit Button function (triggers FastAPI "builds" POST function)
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
      console.log("Build response:", data);
    } catch(err) {
      console.error("Error:", err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      {/* Hardware Hub in the top left corner */}
      <header className="px-8 py-6">
        <h1
          onClick={() => setBuild(null)}
          className="text-emerald-500 text-xl font-semibold cursor-pointer inline-block hover:text-emerald-400 transition-colors"
        >
          Hardware Hub
        </h1>
      </header>

      {/* Main content div */}
      <div className="max-w-6xl mx-auto px-8">
        {build ? (
          <div>
            <button
              onClick={() => setBuild(null)}
              className="text-neutral-400 hover:text-white text-sm mb-6"
            >
              ← New build
            </button>

            {/* Summary Bar (lives above the two part card columns */}
            <SummaryBar newTotal={build.total_new_price} />

            {/* Section labels above the two columns */}
            <div className="grid grid-cols-2 gap-6 mb-2 text-neutral-500 text-xs uppercase tracking-wider">
              <div>● Current build (new)</div>
              <div>● Best used matches</div>
            </div>

            {/* New Part Card Column (the left one) */}
            <div className="grid grid-cols-2 gap-6">
              <div className="flex flex-col gap-3">
                {build.parts.map((part) => (
                  <PartCard key={part.id} part={part} />
                ))}
              </div>

            {/* Used Part Card Column (the right one) */}
              <div className="flex flex-col gap-3">
                {build.parts.map((part) => (
                  <UsedCard key={part.id} buildId={build.build_id} partId={part.id} />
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