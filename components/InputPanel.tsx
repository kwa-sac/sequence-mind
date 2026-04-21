"use client";
import { useState } from "react";
import { PRESETS } from "@/lib/presets";
import { validateText } from "@/lib/tokenizer";
import { cn } from "@/lib/utils";

interface Props {
  onSubmit: (text: string) => void;
  disabled?: boolean;
}

export default function InputPanel({ onSubmit, disabled }: Props) {
  const [text, setText] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const len = text.length;
  const counterColor =
    len === 0 ? "text-[var(--text-tertiary)]"
    : len < 200 ? "text-[var(--warn)]"
    : len > 2000 ? "text-[var(--error)]"
    : "text-[var(--success)]";

  function selectPreset(id: string) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setSelectedPreset(id);
    setText(p.text);
    setError(null);
  }

  function handleSubmit() {
    const result = validateText(text);
    if (!result.ok) {
      setError(result.error ?? null);
      return;
    }
    setError(null);
    onSubmit(text);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div>
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)] tracking-wide uppercase">
          01 — Input Corpus
        </h2>
        <p className="text-[var(--text-secondary)] text-xs mt-1">
          Paste any text or select a preset. Recommended: 400–800 characters.
        </p>
      </div>

      {/* Preset chips */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => selectPreset(p.id)}
            disabled={disabled}
            title={p.why}
            className={cn(
              "px-3 py-1.5 rounded text-xs font-mono border transition-all duration-150",
              selectedPreset === p.id
                ? "border-[var(--lstm)] bg-[var(--lstm-dim)] text-[var(--text-primary)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            )}
          >
            {p.id} · {p.label}
          </button>
        ))}
      </div>

      {/* Textarea */}
      <div className="relative">
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSelectedPreset(null);
            setError(null);
          }}
          disabled={disabled}
          placeholder="Paste any text — a poem, speech, article, your own writing..."
          rows={8}
          className={cn(
            "w-full rounded-lg border p-3 text-sm font-mono resize-none",
            "bg-[var(--surface-2)] text-[var(--text-primary)]",
            "placeholder:text-[var(--text-tertiary)]",
            "focus:outline-none focus:ring-1",
            error
              ? "border-[var(--error)] focus:ring-[var(--error)]"
              : "border-[var(--border)] focus:ring-[var(--lstm)]",
            "transition-colors duration-150",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        />
        <span className={cn("absolute bottom-3 right-3 text-xs font-mono", counterColor)}>
          {len}/2000
        </span>
      </div>

      {error && (
        <p className="text-[var(--error)] text-xs font-mono">{error}</p>
      )}

      {/* Submit */}
      <button
        id="train-btn"
        onClick={handleSubmit}
        disabled={disabled || len === 0}
        className={cn(
          "w-full py-3 rounded-lg font-display text-sm font-semibold uppercase tracking-widest",
          "bg-[var(--lstm)] text-white transition-all duration-150",
          "hover:opacity-90 active:scale-[0.99]",
          "disabled:opacity-40 disabled:cursor-not-allowed"
        )}
      >
        Train All Models →
      </button>
    </div>
  );
}
