import { IconClipboard, IconTrash } from "@tabler/icons-react";

interface PCPPInputProps {
  text: string;
  onTextChange: (value: string) => void;
  onSubmit: () => void;
}

export default function PCPPInput({ text, onTextChange, onSubmit }: PCPPInputProps) {
  const handlePaste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      onTextChange(clipboardText);
    } catch {
      // Browser blocked clipboard access — user can paste manually
    }
  };

  const handleClear = () => {
    onTextChange("");
  };

  return (
    <div className="max-w-3xl mx-auto text-center">
      <h1 className="text-4xl font-semibold mb-3 text-emerald-500 ">
        Optimize your build with used parts.
      </h1>
      <p className="text-neutral-400 mb-10 max-w-xl mx-auto">
        Paste your PCPartPicker list below to find the best deals on the
        used market. Save up to 40% on GPUs, CPUs, and high-performance RAM.
      </p>

      {/* macOS-style framed textarea */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden text-left focus-within:border-emerald-600 transition-colors">
        {/* Window chrome */}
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

        {/* Textarea with paste/clear buttons overlaid */}
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            placeholder={`[PCPartPicker Part List]\n\nCPU: AMD Ryzen 7 7800X3D 4.2 GHz 8-Core Processor\nMotherboard: Gigabyte B650 GAMING X AX ATX AM5\nMemory: G.Skill Flare X5 32 GB (2 x 16 GB) DDR5-6000 CL30\nVideo Card: NVIDIA Founders Edition GeForce RTX 4080 16 GB...`}
            rows={10}
            className="w-full bg-transparent p-4 text-sm text-neutral-200 placeholder-neutral-600 font-mono resize-y focus:outline-none"
          />

          {/* Buttons anchored to bottom-right of textarea */}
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