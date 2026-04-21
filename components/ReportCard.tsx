"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS, formatMs } from "@/lib/utils";
import type { ModelType } from "@/lib/models";
import { Trophy } from "lucide-react";

interface ModelSummary {
  type: ModelType; metrics: TrainingMetrics[];
  paramCount: number; totalEpochs: number; trainTimeMs: number;
}
interface Props { models: ModelSummary[]; }

const TYPES: ModelType[] = ["rnn", "lstm", "gru"];

function coherence(loss: number): { label: string; color: string } {
  if (loss > 2.5) return { label: "Low", color: "var(--error)" };
  if (loss > 1.8) return { label: "Fair", color: "var(--warn)" };
  return { label: "High", color: "var(--success)" };
}

export default function ReportCard({ models }: Props) {
  const byType = Object.fromEntries(models.map((m) => [m.type, m])) as Record<ModelType, ModelSummary>;

  const bestLoss = Math.min(...models.map((m) => m.metrics.at(-1)?.trainLoss ?? 99));
  const fastestType = models.reduce((a, b) => (a.trainTimeMs < b.trainTimeMs ? a : b)).type;

  return (
    <div className="glass rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
        <Trophy className="w-4 h-4" style={{ color: "var(--lstm)" }} />
        <h3 className="font-display text-sm font-semibold" style={{ color: "var(--text-1)" }}>Model Report Card</h3>
      </div>

      {/* 3-column summary cards */}
      <div className="grid grid-cols-3 gap-px" style={{ background: "var(--border)" }}>
        {TYPES.map((type) => {
          const m = byType[type];
          if (!m) return null;
          const color = MODEL_COLORS[type];
          const last = m.metrics.at(-1);
          const coh = coherence(last?.trainLoss ?? 99);
          const isBest = last?.trainLoss === bestLoss;
          const isFastest = type === fastestType;

          return (
            <div key={type} className="p-5 flex flex-col gap-3" style={{ background: "var(--bg, #040812)" }}>
              {/* Model header */}
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold" style={{ color }}>
                  {MODEL_LABELS[type]}
                </span>
                <div className="flex gap-1">
                  {isBest && <span className="text-[9px] px-1.5 py-0.5 rounded font-mono" style={{ background: `${color}22`, color }}>best loss</span>}
                  {isFastest && <span className="text-[9px] px-1.5 py-0.5 rounded font-mono" style={{ background: "rgba(52,211,153,0.15)", color: "var(--success)" }}>fastest</span>}
                </div>
              </div>

              {/* Stats */}
              {[
                { l: "Train Loss", v: last?.trainLoss?.toFixed(3) ?? "—" },
                { l: "Val Loss",   v: last?.valLoss?.toFixed(3) ?? "—" },
                { l: "Epochs",     v: `${m.metrics.length}/${m.totalEpochs}` },
                { l: "Train Time", v: formatMs(m.trainTimeMs) },
                { l: "Parameters", v: `${(m.paramCount / 1000).toFixed(1)}K` },
              ].map(({ l, v }) => (
                <div key={l}>
                  <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: "var(--text-3)" }}>{l}</div>
                  <div className="text-sm font-mono font-semibold mt-0.5" style={{ color: "var(--text-1)" }}>{v}</div>
                </div>
              ))}

              {/* Coherence badge */}
              <div className="mt-auto px-2 py-1 rounded-lg text-center text-[10px] font-mono" style={{ background: `${coh.color}11`, color: coh.color, border: `1px solid ${coh.color}33` }}>
                Coherence: {coh.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
