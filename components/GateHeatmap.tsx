"use client";
import { MODEL_COLORS } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

interface Props {
  type: ModelType;
  // gateData: rows of activation values per timestep
  // Each row = one gate, each column = one timestep (last 40)
  gateData: Float32Array[] | null;
  gateNames: string[];
}

function valueToOpacity(v: number): number {
  return Math.max(0.05, Math.min(1, Math.abs(v)));
}

export default function GateHeatmap({ type, gateData, gateNames }: Props) {
  const color = MODEL_COLORS[type];

  if (!gateData || gateData.length === 0) {
    return (
      <div
        className="h-24 rounded flex items-center justify-center text-[var(--text-tertiary)] text-xs font-mono"
        style={{ border: "1px solid var(--border)", background: "var(--surface-2)" }}
      >
        Generate to see gate activations
      </div>
    );
  }

  const numGates = gateData.length;
  const numSteps = gateData[0].length;

  return (
    <div className="flex flex-col gap-1">
      {gateData.map((row, gateIdx) => (
        <div key={gateIdx} className="flex items-center gap-1">
          <span
            className="text-[9px] font-mono w-16 shrink-0 text-right pr-1"
            style={{ color }}
          >
            {gateNames[gateIdx] ?? `G${gateIdx}`}
          </span>
          <div className="flex gap-px flex-1 h-4">
            {Array.from(row).map((val, t) => (
              <div
                key={t}
                className="flex-1 rounded-[1px]"
                style={{
                  background: color,
                  opacity: valueToOpacity(val),
                }}
                title={`${gateNames[gateIdx]}, t=${t}: ${val.toFixed(3)}`}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="flex justify-between text-[9px] font-mono text-[var(--text-tertiary)] mt-0.5 ml-[68px]">
        <span>t-{numSteps}</span>
        <span>t-0</span>
      </div>
    </div>
  );
}

export const GATE_NAMES: Record<ModelType, string[]> = {
  rnn: ["hidden"],
  lstm: ["forget", "input", "output", "cell"],
  gru: ["update", "reset"],
};
