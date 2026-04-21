"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

interface ModelData {
  type: ModelType;
  metrics: TrainingMetrics[];
}

interface Props {
  models: ModelData[];
  totalEpochs: number;
}

const PAD = { top: 16, right: 12, bottom: 32, left: 44 };
const W = 480;
const H = 200;
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

function scaledPath(
  metrics: TrainingMetrics[],
  key: "trainLoss" | "valLoss",
  totalEpochs: number,
  maxLoss: number
): string {
  if (metrics.length === 0) return "";
  const pts = metrics.map((m) => {
    const x = PAD.left + (m.epoch / Math.max(totalEpochs - 1, 1)) * INNER_W;
    const y = PAD.top + INNER_H - (m[key] / maxLoss) * INNER_H;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return "M" + pts.join("L");
}

export default function LossCurve({ models, totalEpochs }: Props) {
  const allLosses = models.flatMap((m) =>
    m.metrics.flatMap((x) => [x.trainLoss, x.valLoss])
  ).filter(isFinite);
  const maxLoss = allLosses.length ? Math.max(...allLosses) * 1.05 : 3;

  // Y axis ticks
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: (t * maxLoss).toFixed(2),
    y: PAD.top + INNER_H - t * INNER_H,
  }));

  // X axis ticks (epoch marks)
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(t * totalEpochs),
    x: PAD.left + t * INNER_W,
  }));

  return (
    <div>
      <p className="text-[var(--text-tertiary)] text-[10px] font-mono uppercase tracking-wider mb-1">
        Loss — All Models · Solid=Train Dashed=Val
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        style={{ background: "transparent" }}
      >
        {/* Grid lines */}
        {ticks.map((t) => (
          <g key={t.val}>
            <line
              x1={PAD.left}
              y1={t.y}
              x2={W - PAD.right}
              y2={t.y}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 4}
              y={t.y + 3}
              textAnchor="end"
              fontSize="8"
              fill="rgba(255,255,255,0.3)"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.val}
            </text>
          </g>
        ))}

        {/* X axis ticks */}
        {xTicks.map((t) => (
          <g key={t.val}>
            <line
              x1={t.x}
              y1={PAD.top}
              x2={t.x}
              y2={H - PAD.bottom}
              stroke="rgba(255,255,255,0.04)"
              strokeWidth="1"
            />
            <text
              x={t.x}
              y={H - PAD.bottom + 12}
              textAnchor="middle"
              fontSize="8"
              fill="rgba(255,255,255,0.3)"
              fontFamily="JetBrains Mono, monospace"
            >
              {t.val}
            </text>
          </g>
        ))}

        {/* Paths */}
        {models.map(({ type, metrics }) => {
          const color = MODEL_COLORS[type];
          const trainPath = scaledPath(metrics, "trainLoss", totalEpochs, maxLoss);
          const valPath = scaledPath(metrics, "valLoss", totalEpochs, maxLoss);
          return (
            <g key={type}>
              {trainPath && (
                <path d={trainPath} stroke={color} strokeWidth="1.5" fill="none" />
              )}
              {valPath && (
                <path
                  d={valPath}
                  stroke={color}
                  strokeWidth="1"
                  fill="none"
                  strokeDasharray="4 3"
                  strokeOpacity="0.6"
                />
              )}
            </g>
          );
        })}

        {/* Scan-line overlay on chart */}
        <rect
          x={PAD.left}
          y={PAD.top}
          width={INNER_W}
          height={INNER_H}
          fill="url(#scanlines)"
          opacity="0.2"
        />
        <defs>
          <pattern id="scanlines" x="0" y="0" width="1" height="4" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="1" y2="0" stroke="black" strokeWidth="1" />
          </pattern>
        </defs>
      </svg>

      {/* Legend */}
      <div className="flex gap-4 mt-1">
        {models.map(({ type }) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="w-4 h-0.5" style={{ background: MODEL_COLORS[type] }} />
            <span className="text-[10px] font-mono" style={{ color: MODEL_COLORS[type] }}>
              {MODEL_LABELS[type]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
