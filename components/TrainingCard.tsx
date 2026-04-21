"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS, formatMs } from "@/lib/utils";
import type { ModelType } from "@/lib/models";
import { cn } from "@/lib/utils";

interface Props {
  type: ModelType;
  metrics: TrainingMetrics[];
  paramCount: number;
  totalEpochs: number;
  status: "idle" | "training" | "done" | "cancelled";
}

export default function TrainingCard({ type, metrics, paramCount, totalEpochs, status }: Props) {
  const color = MODEL_COLORS[type];
  const label = MODEL_LABELS[type];
  const last = metrics[metrics.length - 1];
  const epoch = last?.epoch ?? 0;
  const loss = last?.trainLoss.toFixed(3) ?? "—";
  const valLoss = last?.valLoss.toFixed(3) ?? "—";
  const ms = last ? formatMs(last.msPerEpoch) : "—";
  const progress = totalEpochs > 0 ? (epoch + 1) / totalEpochs : 0;

  const statusLabel = {
    idle: "STANDBY",
    training: "TRAINING",
    done: "COMPLETE",
    cancelled: "CANCELLED",
  }[status];

  return (
    <div
      className="rounded-lg border p-4 flex flex-col gap-3"
      style={{
        borderColor: status === "training" ? color : "var(--border)",
        background: "var(--surface)",
        boxShadow: status === "training" ? `0 0 12px ${color}22` : "none",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: color, boxShadow: status === "training" ? `0 0 6px ${color}` : "none" }} />
          <span className="font-display text-sm font-semibold" style={{ color }}>
            {label}
          </span>
        </div>
        <span
          className={cn(
            "text-[10px] font-mono px-2 py-0.5 rounded",
            status === "training" && "animate-pulse"
          )}
          style={{
            color,
            background: `${color}18`,
            border: `1px solid ${color}33`,
          }}
        >
          {statusLabel}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-[var(--surface-3)] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${progress * 100}%`, background: color }}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
        <div>
          <span className="text-[var(--text-tertiary)]">EPOCH </span>
          <span className="text-[var(--text-primary)]">
            {status !== "idle" ? `${epoch + 1}/${totalEpochs}` : `—/${totalEpochs}`}
          </span>
        </div>
        <div>
          <span className="text-[var(--text-tertiary)]">SPEED </span>
          <span className="text-[var(--text-primary)]">{ms}/ep</span>
        </div>
        <div>
          <span className="text-[var(--text-tertiary)]">LOSS </span>
          <span className="text-[var(--text-primary)]">{loss}</span>
        </div>
        <div>
          <span className="text-[var(--text-tertiary)]">VAL </span>
          <span className="text-[var(--text-primary)]">{valLoss}</span>
        </div>
        <div className="col-span-2">
          <span className="text-[var(--text-tertiary)]">PARAMS </span>
          <span className="text-[var(--text-primary)]">{paramCount.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
