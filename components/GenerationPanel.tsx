"use client";
import { useState, useRef, useCallback } from "react";
import * as tf from "@tensorflow/tfjs";
import type { ModelType } from "@/lib/models";
import { Vocabulary } from "@/lib/tokenizer";
import { generateStream, detectLoop } from "@/lib/generator";
import { MODEL_COLORS, MODEL_LABELS, cn } from "@/lib/utils";
import GateHeatmap, { GATE_NAMES } from "./GateHeatmap";
import HiddenStateGrid from "./HiddenStateGrid";

interface ModelBundle {
  type: ModelType;
  model: tf.LayersModel;
}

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

const DEFAULT_STREAM: StreamState = {
  text: "",
  running: false,
  gateData: null,
  hiddenState: null,
};

export default function GenerationPanel({ models, vocab, seqLen, hiddenUnits, disabled }: Props) {
  const [seed, setSeed] = useState("");
  const [temperature, setTemperature] = useState(0.5);
  const [genLength, setGenLength] = useState(200);
  const [streams, setStreams] = useState<Record<ModelType, StreamState>>({
    rnn: { ...DEFAULT_STREAM },
    lstm: { ...DEFAULT_STREAM },
    gru: { ...DEFAULT_STREAM },
  });
  const cancelRef = useRef(false);
  const running = Object.values(streams).some((s) => s.running);

  function updateStream(type: ModelType, patch: Partial<StreamState>) {
    setStreams((prev) => ({ ...prev, [type]: { ...prev[type], ...patch } }));
  }

  async function generate() {
    if (!seed.trim() || disabled) return;
    cancelRef.current = false;

    // Reset
    for (const { type } of models) {
      updateStream(type, { text: seed, running: true, gateData: null, hiddenState: null });
    }

    // Run all three generators concurrently
    await Promise.all(
      models.map(async ({ type, model }) => {
        let tempBoost = 0;
        let generatedText = seed;

        try {
          const gen = generateStream(model, seed, vocab, seqLen, genLength, temperature + tempBoost);
          for await (const step of gen) {
            if (cancelRef.current) break;

            generatedText += step.char;

            if (detectLoop(generatedText)) {
              tempBoost = Math.min(tempBoost + 0.2, 0.6);
            }

            updateStream(type, { text: generatedText });
            await new Promise((r) => setTimeout(r, 30));
          }
        } catch (e) {
          console.error(type, e);
        }

        updateStream(type, { running: false });
      })
    );
  }

  function cancel() {
    cancelRef.current = true;
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-base font-semibold text-[var(--text-primary)] tracking-wide uppercase">
          03 — Generation
        </h2>
        <p className="text-[var(--text-secondary)] text-xs mt-1">
          Type a seed phrase. Watch all three models complete it differently.
        </p>
      </div>

      {/* Seed + controls */}
      <div className="flex flex-col gap-3">
        <input
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          disabled={disabled || running}
          placeholder="Type a seed phrase..."
          className={cn(
            "w-full rounded-lg border px-3 py-2 text-sm font-mono",
            "bg-[var(--surface-2)] text-[var(--text-primary)]",
            "border-[var(--border)] focus:border-[var(--gru)] focus:outline-none focus:ring-1 focus:ring-[var(--gru)]",
            "placeholder:text-[var(--text-tertiary)]",
            "disabled:opacity-50"
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[var(--text-tertiary)] uppercase">
              Temperature: {temperature.toFixed(1)}
            </span>
            <input
              type="range"
              min="0.1"
              max="1.5"
              step="0.1"
              value={temperature}
              onChange={(e) => setTemperature(parseFloat(e.target.value))}
              disabled={running}
              className="accent-[#14B8A6]"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[10px] font-mono text-[var(--text-tertiary)] uppercase">
              Length: {genLength}
            </span>
            <input
              type="range"
              min="50"
              max="500"
              step="50"
              value={genLength}
              onChange={(e) => setGenLength(parseInt(e.target.value))}
              disabled={running}
              className="accent-[#14B8A6]"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <button
            onClick={generate}
            disabled={disabled || running || !seed.trim()}
            className={cn(
              "flex-1 py-2.5 rounded-lg font-display text-sm font-semibold uppercase tracking-widest",
              "bg-[var(--gru)] text-white transition-all",
              "hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            )}
          >
            {running ? "Generating..." : "Generate →"}
          </button>
          {running && (
            <button
              onClick={cancel}
              className="px-4 py-2 rounded-lg border border-[var(--error)] text-[var(--error)] text-xs font-mono"
            >
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Output streams */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(["rnn", "lstm", "gru"] as ModelType[]).map((type) => {
          const color = MODEL_COLORS[type];
          const state = streams[type];
          return (
            <div
              key={type}
              className="rounded-lg border flex flex-col gap-3 p-4"
              style={{
                borderColor: state.running ? color : "var(--border)",
                background: "var(--surface)",
                boxShadow: state.running ? `0 0 12px ${color}22` : "none",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm font-semibold" style={{ color }}>
                  {MODEL_LABELS[type]}
                </span>
                {state.running && (
                  <div
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ background: color }}
                  />
                )}
              </div>

              <div
                className="rounded p-3 text-xs font-mono leading-relaxed min-h-[120px] whitespace-pre-wrap break-words"
                style={{ background: "var(--surface-2)", color: "var(--text-primary)" }}
              >
                {state.text || (
                  <span className="text-[var(--text-tertiary)]">Output will appear here...</span>
                )}
              </div>

              {/* Gate heatmap */}
              <div>
                <p className="text-[9px] font-mono text-[var(--text-tertiary)] uppercase mb-1">
                  Gate Activations (last 40 steps)
                </p>
                <GateHeatmap
                  type={type}
                  gateData={state.gateData}
                  gateNames={GATE_NAMES[type]}
                />
              </div>

              {/* Hidden state */}
              <div>
                <p className="text-[9px] font-mono text-[var(--text-tertiary)] uppercase mb-1">
                  Hidden State ({hiddenUnits} units)
                </p>
                <HiddenStateGrid
                  type={type}
                  hiddenState={state.hiddenState}
                  units={hiddenUnits}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
