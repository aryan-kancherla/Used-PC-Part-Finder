import { IconClipboard, IconTrash } from "@tabler/icons-react";

interface PCPPInputProps {
  text: string;
  onTextChange: (value: string) => void;
  onSubmit: () => void;
  error: string | null;
}

export default function PCPPInput({ text, onTextChange, onSubmit, error }: PCPPInputProps) {
  const handlePaste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      onTextChange(clipboardText);
    } catch {
    }
  };

  const handleClear = () => {
    onTextChange("");
  };

  return (
    <div className="max-w-3xl mx-auto text-center">
      <h1 className="text-4xl font-semibold mb-3">
        Optimize your build with used parts.
      </h1>
      <p className="text-neutral-400 mb-8 max-w-xl mx-auto">
        Paste your PCPartPicker list below to find the best deals on the
        used market. Save up to 40% on GPUs, CPUs, and high-performance RAM.
      </p>

      {/* How-to steps */}
      <div className="max-w-xl mx-auto mb-8 text-left bg-neutral-900/50 border border-neutral-800 rounded-lg p-4">
        <div className="text-neutral-300 text-sm font-medium mb-2">
          How to get your list:
        </div>
        <ol className="text-neutral-400 text-sm space-y-1.5 list-decimal list-inside">
          <li>Open your parts list on PCPartPicker</li>
          <li>
            In the <span className="text-neutral-200">Markup</span> row, click the{" "}
            <span className="text-emerald-400">PCPP icon</span> (the square logo) to copy it
          </li>
          <li>Paste it below and hit “Find used parts”</li>
        </ol>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden text-left focus-within:border-emerald-600 transition-colors">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/60"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500/60"></div>
            <div className="w-3 h-3 rounded-full bg-green-500/60"></div>
          </div>
          <div className="text-neutral-500 text-xs font-mono uppercase tracking-wider">
            PCPartPicker_Markdown_Import
          </div>
        </div>

        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={`[PCPartPicker Part List](https://pcpartpicker.com/list/...)\nType|Item|Price\n:----|:----|:----\n**CPU** | [AMD Ryzen 7 9800X3D 4.7 GHz 8-Core Processor](...) | $444.99\n**Video Card** | [Gigabyte GAMING OC Radeon RX 9060 XT 16 GB](...) | $459.99\n...`}
            rows={10}
            className="w-full bg-transparent p-4 text-sm text-neutral-200 placeholder-neutral-600 font-mono resize-y focus:outline-none"
          />

          <div className="absolute bottom-3 right-3 flex gap-2">
            <button
              onClick={handleClear}
              disabled={!text}
              title="Clear input"
              className="p-2 rounded-md bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <IconTrash size={16} />
            </button>
            <button
              onClick={handlePaste}
              title="Paste from clipboard"
              className="p-2 rounded-md bg-neutral-800 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-colors"
            >
              <IconClipboard size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Error message — only shown when a submit fails */}
      {error && (
        <p className="mt-4 text-red-400 text-sm max-w-xl mx-auto">
          {error}
        </p>
      )}

      <button
        onClick={onSubmit}
        disabled={!text.trim()}
        className="mt-6 px-8 py-3 rounded-lg font-medium bg-emerald-600 text-white hover:bg-emerald-500 disabled:bg-neutral-700 disabled:text-neutral-500 disabled:cursor-not-allowed transition-colors"
      >
        Find used parts
      </button>
    </div>
  );
}