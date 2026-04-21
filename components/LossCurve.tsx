"use client";
import { TrainingMetrics } from "@/lib/trainer";
import { MODEL_COLORS, MODEL_LABELS } from "@/lib/utils";
import type { ModelType } from "@/lib/models";

interface ModelData { type: ModelType; metrics: TrainingMetrics[]; }
interface Props { models: ModelData[]; totalEpochs: number; }

const PAD = { top: 20, right: 16, bottom: 36, left: 48 };
const W = 600; const H = 220;
const IW = W - PAD.left - PAD.right;
const IH = H - PAD.top - PAD.bottom;

function toPath(metrics: TrainingMetrics[], key: "trainLoss" | "valLoss", epochs: number, maxL: number): string {
  if (!metrics.length) return "";
  return "M" + metrics.map((m) => {
    const x = PAD.left + (m.epoch / Math.max(epochs - 1, 1)) * IW;
    const y = PAD.top + IH - Math.min(m[key] / maxL, 1) * IH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join("L");
}

export default function LossCurve({ models, totalEpochs }: Props) {
  const allLoss = models.flatMap((m) => m.metrics.flatMap((x) => [x.trainLoss, x.valLoss])).filter(isFinite);
  const maxLoss = allLoss.length ? Math.max(...allLoss) * 1.08 : 3;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const xTicks = [0, 0.25, 0.5, 0.75, 1];

  const hasData = models.some((m) => m.metrics.length > 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-mono uppercase tracking-wider" style={{ color: "var(--text-3)" }}>
          Loss Convergence · All Models
        </p>
        <div className="flex items-center gap-1 text-[10px] font-mono" style={{ color: "var(--text-4, rgba(255,255,255,0.15))" }}>
          <span>─</span> train &nbsp; <span>╌</span> validation
        </div>
      </div>

      {!hasData ? (
        <div className="flex items-center justify-center h-32 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          <p className="text-xs font-mono" style={{ color: "var(--text-3)" }}>Waiting for training to start…</p>
        </div>
      ) : (
        <div className="relative rounded-xl overflow-hidden scanlines" style={{ background: "rgba(0,0,0,0.2)" }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            {/* Grid lines */}
            {ticks.map((t) => {
              const y = PAD.top + IH - t * IH;
              return (
                <g key={t}>
                  <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                  <text x={PAD.left - 6} y={y + 3.5} textAnchor="end" fontSize="8" fill="rgba(255,255,255,0.25)" fontFamily="JetBrains Mono, monospace">
                    {(t * maxLoss).toFixed(2)}
                  </text>
                </g>
              );
            })}

            {xTicks.map((t) => {
              const x = PAD.left + t * IW;
              return (
                <g key={t}>
                  <line x1={x} y1={PAD.top} x2={x} y2={H - PAD.bottom} stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                  <text x={x} y={H - PAD.bottom + 14} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.25)" fontFamily="JetBrains Mono, monospace">
                    {Math.round(t * totalEpochs)}
                  </text>
                </g>
              );
            })}

            {/* Axis labels */}
            <text x={W / 2} y={H - 2} textAnchor="middle" fontSize="8" fill="rgba(255,255,255,0.2)" fontFamily="JetBrains Mono, monospace">epoch</text>

            {/* Glow filter */}
            <defs>
              {models.map(({ type }) => (
                <filter key={type} id={`glow-${type}`} x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              ))}
            </defs>

            {/* Lines */}
            {models.map(({ type, metrics }) => {
              const color = MODEL_COLORS[type];
              const train = toPath(metrics, "trainLoss", totalEpochs, maxLoss);
              const val = toPath(metrics, "valLoss", totalEpochs, maxLoss);
              return (
                <g key={type} filter={`url(#glow-${type})`}>
                  {train && <path d={train} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                  {val && <path d={val} stroke={color} strokeWidth="1.2" fill="none" strokeDasharray="5 3" strokeOpacity="0.55" strokeLinecap="round" />}
                  {/* Last point dot */}
                  {metrics.length > 0 && (() => {
                    const last = metrics[metrics.length - 1];
                    const x = PAD.left + (last.epoch / Math.max(totalEpochs - 1, 1)) * IW;
                    const y = PAD.top + IH - Math.min(last.trainLoss / maxLoss, 1) * IH;
                    return <circle cx={x} cy={y} r="3" fill={color} />;
                  })()}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-5">
        {models.map(({ type }) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className="w-5 h-0.5 rounded" style={{ background: MODEL_COLORS[type] }} />
            <span className="text-[11px] font-mono" style={{ color: MODEL_COLORS[type] }}>{MODEL_LABELS[type]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
