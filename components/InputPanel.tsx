"use client";
import { useState } from "react";
import { PRESETS } from "@/lib/presets";
import { validateText } from "@/lib/tokenizer";
import { cn } from "@/lib/utils";
import { Sparkles, AlertCircle, ChevronDown } from "lucide-react";

interface Props {
  onSubmit: (text: string) => void;
  disabled?: boolean;
}

export default function InputPanel({ onSubmit, disabled }: Props) {
  const [text, setText] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const len = text.length;
  const pct = Math.min(len / 2000, 1);

  const counterColor =
    len === 0     ? "var(--text-3)"
    : len < 200   ? "var(--warn)"
    : len > 2000  ? "var(--error)"
    : "var(--success)";

  function selectPreset(id: string) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setSelectedPreset(id);
    setText(p.text);
    setError(null);
  }

  function handleSubmit() {
    const result = validateText(text);
    if (!result.ok) { setError(result.error ?? null); return; }
    setError(null);
    onSubmit(text);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Label */}
      <div>
        <h3 className="font-display text-lg font-semibold mb-1" style={{ color: "var(--text-1)" }}>
          Start with your text
        </h3>
        <p className="text-sm" style={{ color: "var(--text-2)" }}>
          Paste anything — prose, code, lyrics, a speech. Or pick a preset below to see a specific architectural difference emerge.
        </p>
      </div>

      {/* Preset pills */}
      <div>
        <p className="text-xs font-mono mb-2.5 uppercase tracking-wider" style={{ color: "var(--text-3)" }}>
          Quick presets
        </p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => selectPreset(p.id)}
              disabled={disabled}
              title={p.why}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-xs font-mono transition-all duration-200",
                "border hover:scale-105 active:scale-95",
                selectedPreset === p.id
                  ? "text-white"
                  : "hover:border-[color:var(--border-hover)]"
              )}
              style={selectedPreset === p.id
                ? { background: "var(--lstm-a)", border: "1px solid var(--lstm)", color: "var(--lstm)" }
                : { background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-2)" }
              }
            >
              <span className="font-semibold">{p.id}</span> · {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); setSelectedPreset(null); setError(null); }}
          disabled={disabled}
          placeholder="Paste any text here — a poem, speech, article, your own writing..."
          rows={7}
          className="w-full rounded-xl p-4 text-sm font-mono resize-none focus:outline-none transition-all duration-200"
          style={{
            background: "var(--surface)",
            border: `1px solid ${error ? "var(--error)" : "var(--border)"}`,
            color: "var(--text-1)",
            lineHeight: "1.7",
          }}
          onFocus={(e) => { if (!error) e.currentTarget.style.borderColor = "var(--lstm)"; }}
          onBlur={(e) => { if (!error) e.currentTarget.style.borderColor = "var(--border)"; }}
        />

        {/* Progress arc */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          {/* Mini progress bar */}
          <div className="w-16 h-1 rounded-full" style={{ background: "var(--border)" }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct * 100}%`, background: counterColor }}
            />
          </div>
          <span className="text-[11px] font-mono" style={{ color: counterColor }}>
            {len}
          </span>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg text-xs font-mono" style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.3)", color: "var(--error)" }}>
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Guidance */}
      {len > 0 && len < 200 && !error && (
        <p className="text-xs" style={{ color: "var(--warn)" }}>
          ⚡ Add {200 - len} more characters for best results (min 200, ideal 400–800)
        </p>
      )}

      {/* Train button */}
      <button
        id="train-btn"
        onClick={handleSubmit}
        disabled={disabled || len === 0}
        className={cn(
          "relative w-full py-3.5 rounded-xl font-display text-sm font-semibold uppercase tracking-widest transition-all duration-200",
          "hover:opacity-90 active:scale-[0.99]",
          "disabled:opacity-30 disabled:cursor-not-allowed",
          !disabled && len >= 200 && "btn-pulse"
        )}
        style={{
          background: "linear-gradient(135deg, var(--lstm) 0%, var(--gru) 100%)",
          color: "white",
          boxShadow: len >= 200 && !disabled ? "0 0 32px var(--lstm-glow)" : "none",
        }}
      >
        <span className="flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4" />
          Train All Three Models
        </span>
      </button>

      {/* Advanced toggle */}
      <button
        onClick={() => setShowAdvanced(!showAdvanced)}
        className="flex items-center justify-center gap-1.5 text-xs font-mono transition-colors"
        style={{ color: "var(--text-3)" }}
      >
        Advanced settings
        <ChevronDown className={cn("w-3 h-3 transition-transform", showAdvanced && "rotate-180")} />
      </button>

      {showAdvanced && (
        <div className="rounded-xl p-4 flex flex-col gap-4" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          <p className="text-xs font-mono" style={{ color: "var(--text-3)" }}>
            These are auto-tuned for your device. Adjust only if you know what you&apos;re doing.
          </p>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono" style={{ color: "var(--text-2)" }}>
            <div>Seq Length: 40 chars</div>
            <div>Hidden Units: auto</div>
            <div>Learning Rate: 0.01</div>
            <div>Batch Size: auto</div>
          </div>
        </div>
      )}
    </div>
  );
}
