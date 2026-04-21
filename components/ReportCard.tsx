"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS, formatMs } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

interface ModelSummary {
  type: ModelType;
  metrics: TrainingMetrics[];
  paramCount: number;
  totalEpochs: number;
  trainTimeMs: number;
}

interface Props {
  models: ModelSummary[];
}

const TYPES: ModelType[] = ["rnn", "lstm", "gru"];

function coherenceLabel(loss: number, len: number): string {
  if (loss > 2.5) return "Low";
  if (loss > 1.8) return "Fair";
  return "High";
}

export default function ReportCard({ models }: Props) {
  const byType = Object.fromEntries(models.map((m) => [m.type, m])) as Record<ModelType, ModelSummary>;

  const fields: { label: string; value: (m: ModelSummary) => string }[] = [
    { label: "Final Loss", value: (m) => (m.metrics.at(-1)?.trainLoss.toFixed(3) ?? "—") },
    { label: "Val Loss", value: (m) => (m.metrics.at(-1)?.valLoss.toFixed(3) ?? "—") },
    { label: "Epochs Run", value: (m) => `${m.metrics.length}/${m.totalEpochs}` },
    { label: "Train Time", value: (m) => formatMs(m.trainTimeMs) },
    { label: "Parameters", value: (m) => m.paramCount.toLocaleString() },
    { label: "Coherence", value: (m) => coherenceLabel(m.metrics.at(-1)?.trainLoss ?? 99, m.metrics.length) },
  ];

  return (
    <div className="rounded-lg border border-[var(--border)] overflow-hidden" style={{ background: "var(--surface)" }}>
      <div className="px-4 py-3 border-b border-[var(--border)]">
        <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
          Model Report Card
        </h3>
      </div>
      <table className="w-full text-xs font-mono">
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th className="text-left px-4 py-2 text-[var(--text-tertiary)] font-normal">Metric</th>
            {TYPES.map((t) => (
              <th key={t} className="px-4 py-2 font-semibold" style={{ color: MODEL_COLORS[t] }}>
                {MODEL_LABELS[t]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.map(({ label, value }) => (
            <tr key={label} className="border-b border-[var(--border)] last:border-none">
              <td className="px-4 py-2 text-[var(--text-tertiary)]">{label}</td>
              {TYPES.map((t) => (
                <td key={t} className="px-4 py-2 text-center text-[var(--text-primary)]">
                  {byType[t] ? value(byType[t]) : "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
