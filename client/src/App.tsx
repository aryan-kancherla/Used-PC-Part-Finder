import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

function App() {

  const [text, setText] = useState("")

  const handleSubmit = () => {
    console.log("User entered this text:", text)
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-semibold mb-2">
          Find your parts on the used market
        </h1>
        <p className="text-neutral-400 mb-6">
          Paste your PCPartPicker Markdown export below.
        </p>

        <textarea
          placeholder="Paste your PCPartPicker export here..."
          onChange={(e) => setText(e.target.value)}
          rows={10}
          className="w-full bg-neutral-900 border border-neutral-700 rounded-lg p-4 text-sm text-neutral-200 placeholder-neutral-600 font-mono resize-y focus:outline-none focus:border-emerald-500"
        />

        <button onClick={handleSubmit}
                disabled={!text.trim()}
                className="mt-4 w-full py-3 rounded-lg font-medium bg-emerald-600 text-white hover:bg-emerald-500">
          Find used parts
        </button>
      </div>
    </div>
  );
}

export default App;
