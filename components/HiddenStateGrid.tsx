"use client";
import { MODEL_COLORS } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

interface Props {
  type: ModelType;
  hiddenState: Float32Array | null;
  units: number;
}

export default function HiddenStateGrid({ type, hiddenState, units }: Props) {
  const color = MODEL_COLORS[type];
  const cols = 16;
  const rows = Math.ceil(units / cols);

  if (!hiddenState) {
    return (
      <div
        className="h-16 rounded flex items-center justify-center text-[var(--text-tertiary)] text-xs font-mono"
        style={{ border: "1px solid var(--border)", background: "var(--surface-2)" }}
      >
        Hidden state: —
      </div>
    );
  }

  return (
    <div
      className="grid gap-px p-2 rounded"
      style={{
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        background: "var(--surface-2)",
        border: "1px solid var(--border)",
      }}
    >
      {Array.from({ length: rows * cols }).map((_, i) => {
        const val = hiddenState[i] ?? 0;
        const opacity = Math.max(0.05, Math.min(1, (val + 1) / 2));
        return (
          <div
            key={i}
            className="aspect-square rounded-[1px]"
            style={{ background: color, opacity }}
            title={`h[${i}] = ${val.toFixed(3)}`}
          />
        );
      })}
    </div>
  );
}
