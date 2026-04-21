"use client";
import { useState, useRef } from "react";
import * as tf from "@tensorflow/tfjs";
import type { ModelType } from "@/lib/models";
import { Vocabulary } from "@/lib/tokenizer";
import { generateStream, detectLoop } from "@/lib/generator";
import { MODEL_COLORS, MODEL_LABELS, cn } from "@/lib/utils";
import GateHeatmap, { GATE_NAMES } from "./GateHeatmap";
import HiddenStateGrid from "./HiddenStateGrid";
import { Play, Square, Thermometer, Hash } from "lucide-react";

interface ModelBundle { type: ModelType; model: tf.LayersModel; }
interface Props {
  models: ModelBundle[];
  vocab: Vocabulary;
  seqLen: number;
  hiddenUnits: number;
  disabled?: boolean;
}

interface StreamState {
  text: string;
  running: boolean;
  gateData: Float32Array[] | null;
  hiddenState: Float32Array | null;
}

const DEFAULT: StreamState = { text: "", running: false, gateData: null, hiddenState: null };

export default function GenerationPanel({ models, vocab, seqLen, hiddenUnits, disabled }: Props) {
  const [seed, setSeed] = useState("");
  const [temperature, setTemperature] = useState(0.5);
  const [genLength, setGenLength] = useState(200);
  const [streams, setStreams] = useState<Record<ModelType, StreamState>>({
    rnn: { ...DEFAULT }, lstm: { ...DEFAULT }, gru: { ...DEFAULT },
  });
  const cancelRef = useRef(false);
  const running = Object.values(streams).some((s) => s.running);

  function upd(type: ModelType, patch: Partial<StreamState>) {
    setStreams((p) => ({ ...p, [type]: { ...p[type], ...patch } }));
  }

  async function generate() {
    if (!seed.trim() || disabled) return;
    cancelRef.current = false;
    for (const { type } of models) upd(type, { text: seed, running: true, gateData: null, hiddenState: null });

    await Promise.all(models.map(async ({ type, model }) => {
      let out = seed;
      let tempBoost = 0;
      try {
        for await (const step of generateStream(model, seed, vocab, seqLen, genLength, temperature + tempBoost)) {
          if (cancelRef.current) break;
          out += step.char;
          if (detectLoop(out)) tempBoost = Math.min(tempBoost + 0.2, 0.6);
          upd(type, { text: out });
          await new Promise((r) => setTimeout(r, 25));
        }
      } catch (e) { console.error(type, e); }
      upd(type, { running: false });
    }));
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div>
        <h3 className="font-display text-lg font-semibold mb-1" style={{ color: "var(--text-1)" }}>
          Generate & Compare
        </h3>
        <p className="text-sm" style={{ color: "var(--text-2)" }}>
          Type a seed phrase below. All three models will complete it from that starting point —
          watch how their outputs diverge as sequence length grows.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 p-4 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <input
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          disabled={disabled || running}
          placeholder="Type a seed phrase, e.g. 'The lighthouse keeper'"
          className="w-full rounded-lg px-4 py-3 text-sm font-mono focus:outline-none transition-all"
          style={{ background: "rgba(0,0,0,0.2)", border: "1px solid var(--border)", color: "var(--text-1)" }}
          onFocus={(e) => e.currentTarget.style.borderColor = "var(--gru)"}
          onBlur={(e) => e.currentTarget.style.borderColor = "var(--border)"}
          onKeyDown={(e) => e.key === "Enter" && !running && seed.trim() && generate()}
        />

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-mono uppercase" style={{ color: "var(--text-3)" }}>
                <Thermometer className="w-3 h-3" /> Temperature
              </span>
              <span className="text-xs font-mono" style={{ color: "var(--gru)" }}>{temperature.toFixed(1)}</span>
            </div>
            <input type="range" min="0.1" max="1.5" step="0.1" value={temperature} onChange={(e) => setTemperature(parseFloat(e.target.value))} disabled={running} className="accent-[#2DD4BF]" style={{ background: "var(--surface)" }} />
            <span className="text-[10px]" style={{ color: "var(--text-3)" }}>
              {temperature < 0.5 ? "Precise / repetitive" : temperature > 1.0 ? "Creative / chaotic" : "Balanced"}
            </span>
          </label>

          <label className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-mono uppercase" style={{ color: "var(--text-3)" }}>
                <Hash className="w-3 h-3" /> Length
              </span>
              <span className="text-xs font-mono" style={{ color: "var(--gru)" }}>{genLength}</span>
            </div>
            <input type="range" min="50" max="500" step="50" value={genLength} onChange={(e) => setGenLength(parseInt(e.target.value))} disabled={running} className="accent-[#2DD4BF]" style={{ background: "var(--surface)" }} />
            <span className="text-[10px]" style={{ color: "var(--text-3)" }}>{genLength} characters</span>
          </label>
        </div>

        <div className="flex gap-3">
          <button
            onClick={generate}
            disabled={disabled || running || !seed.trim()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-display text-sm font-semibold uppercase tracking-wider transition-all hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{ background: "linear-gradient(135deg, var(--gru), var(--lstm))", color: "white" }}
          >
            <Play className="w-4 h-4" />
            {running ? "Generating…" : "Generate →"}
          </button>
          {running && (
            <button
              onClick={() => { cancelRef.current = true; }}
              className="px-4 py-3 rounded-xl text-xs font-mono glass-sm transition-all hover:scale-105"
              style={{ color: "var(--error)", border: "1px solid rgba(248,113,113,0.3)" }}
            >
              <Square className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Output columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(["rnn", "lstm", "gru"] as ModelType[]).map((type) => {
          const color = MODEL_COLORS[type];
          const bgVar = type === "rnn" ? "var(--rnn-a)" : type === "lstm" ? "var(--lstm-a)" : "var(--gru-a)";
          const glowVar = type === "rnn" ? "var(--rnn-glow)" : type === "lstm" ? "var(--lstm-glow)" : "var(--gru-glow)";
          const state = streams[type];
          return (
            <div
              key={type}
              className="bento-card glass flex flex-col gap-4 p-5 rounded-2xl"
              style={{
                borderColor: state.running ? color : "var(--border)",
                boxShadow: state.running ? `0 0 0 1px ${glowVar}, 0 0 30px ${bgVar}` : "none",
                transition: "border-color 0.3s, box-shadow 0.3s",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold" style={{ color }}>
                  {MODEL_LABELS[type]}
                </span>
                {state.running && (
                  <div className="flex items-center gap-1 text-[10px] font-mono" style={{ color }}>
                    <span className="animate-pulse w-1.5 h-1.5 rounded-full" style={{ background: color }} />
                    writing…
                  </div>
                )}
              </div>

              {/* Text output */}
              <div
                className="rounded-xl p-3 text-xs font-mono leading-relaxed min-h-[110px] whitespace-pre-wrap break-words"
                style={{ background: "rgba(0,0,0,0.2)", color: "var(--text-1)", border: "1px solid var(--border)" }}
              >
                {state.text || <span style={{ color: "var(--text-3)" }}>Output appears here after you click Generate →</span>}
                {state.running && <span className="cursor-blink" style={{ color }}>▌</span>}
              </div>

              {/* Gate heatmap */}
              <div>
                <p className="text-[9px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--text-3)" }}>Gate Activations</p>
                <GateHeatmap type={type} gateData={state.gateData} gateNames={GATE_NAMES[type]} />
              </div>

              {/* Hidden state */}
              <div>
                <p className="text-[9px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--text-3)" }}>Hidden State ({hiddenUnits} units)</p>
                <HiddenStateGrid type={type} hiddenState={state.hiddenState} units={hiddenUnits} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
