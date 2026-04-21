"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS, formatMs } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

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
  const epoch = last?.epoch ?? -1;
  const progress = totalEpochs > 0 ? Math.max(0, (epoch + 1) / totalEpochs) : 0;
  const training = status === "training";
  const done = status === "done";

  const glowClass = type === "rnn" ? "var(--rnn-glow)" : type === "lstm" ? "var(--lstm-glow)" : "var(--gru-glow)";
  const bgClass = type === "rnn" ? "var(--rnn-a)" : type === "lstm" ? "var(--lstm-a)" : "var(--gru-a)";

  const statusLabel = { idle: "STANDBY", training: "TRAINING", done: "COMPLETE", cancelled: "STOPPED" }[status];

  return (
    <div
      className="bento-card glass flex flex-col gap-4 p-5 rounded-2xl"
      style={{
        borderColor: training ? color : done ? `${color}55` : "var(--border)",
        boxShadow: training ? `0 0 0 1px ${glowClass}, 0 0 40px ${bgClass}, inset 0 0 30px ${bgClass}` : "none",
        transition: "border-color 0.3s, box-shadow 0.3s",
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center font-display text-xs font-bold"
            style={{ background: bgClass, color }}
          >
            {label[0]}
          </div>
          <span className="font-display text-base font-semibold" style={{ color }}>
            {label}
          </span>
        </div>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${training ? "animate-pulse" : ""}`}
          style={{ color, background: bgClass, border: `1px solid ${color}44` }}
        >
          {statusLabel}
        </span>
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex justify-between text-[10px] font-mono mb-1.5" style={{ color: "var(--text-3)" }}>
          <span>epoch {status !== "idle" ? epoch + 1 : "—"}/{totalEpochs}</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--surface-active, rgba(255,255,255,0.08))" }}>
          <div
            className={`h-full rounded-full transition-all duration-500 ${training ? "bar-shimmer" : ""}`}
            style={{
              width: `${progress * 100}%`,
              background: training ? color : `${color}bb`,
              "--current-color": color,
            } as React.CSSProperties}
          />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {[
          { label: "Loss", value: last?.trainLoss?.toFixed(3) ?? "—" },
          { label: "Val Loss", value: last?.valLoss?.toFixed(3) ?? "—" },
          { label: "Speed", value: last ? `${formatMs(last.msPerEpoch)}/ep` : "—" },
          { label: "Params", value: paramCount ? `${(paramCount / 1000).toFixed(1)}K` : "—" },
        ].map(({ label: l, value }) => (
          <div key={l}>
            <div className="text-[9px] font-mono uppercase tracking-wider mb-0.5" style={{ color: "var(--text-3)" }}>{l}</div>
            <div className="text-sm font-mono font-semibold" style={{ color: "var(--text-1)" }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Done indicator */}
      {done && (
        <div className="text-[10px] font-mono text-center py-1 rounded-lg" style={{ background: `${color}11`, color }}>
          ✓ Training complete
        </div>
      )}
    </div>
  );
}
