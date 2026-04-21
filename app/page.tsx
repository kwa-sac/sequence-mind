"use client";
import { useState, useRef, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";
import InputPanel from "@/components/InputPanel";
import TrainingCard from "@/components/TrainingCard";
import LossCurve from "@/components/LossCurve";
import GenerationPanel from "@/components/GenerationPanel";
import ReportCard from "@/components/ReportCard";
import HyperparamPanel, { Hyperparams } from "@/components/HyperparamPanel";
import EducationSection from "@/components/EducationSection";
import { encodeDataset } from "@/lib/tokenizer";
import { buildModel, disposeModel, ModelType } from "@/lib/models";
import { trainModel, TrainingMetrics } from "@/lib/trainer";
import { detectDeviceTier, detectDeviceTierAsync, DeviceTier, MODEL_COLORS, MODEL_LABELS } from "@/lib/utils";
import { Brain, Square } from "lucide-react";

type AppPhase = "input" | "training" | "done";
type ModelStatus = "idle" | "training" | "done" | "cancelled";

interface ModelState {
  metrics: TrainingMetrics[];
  status: ModelStatus;
  paramCount: number;
  trainStartMs: number;
  trainTimeMs: number;
}

const MODEL_TYPES: ModelType[] = ["rnn", "lstm", "gru"];

const DEFAULT_PARAMS: Hyperparams = {
  seqLen: 40,
  hiddenUnits: 128,
  learningRate: 0.01,
  epochs: 50,
};

export default function Home() {
  const [phase, setPhase] = useState<AppPhase>("input");
  const [params, setParams] = useState<Hyperparams>(DEFAULT_PARAMS);
  const [corpus, setCorpus] = useState<string>("");
  const [deviceTier, setDeviceTier] = useState<DeviceTier>(() => detectDeviceTier());

  useEffect(() => {
    detectDeviceTierAsync().then(setDeviceTier);
  }, []);

  const modelsRef = useRef<Partial<Record<ModelType, tf.LayersModel>>>({});
  const cancelRef = useRef(false);

  const [modelStates, setModelStates] = useState<Record<ModelType, ModelState>>({
    rnn: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    lstm: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    gru: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
  });

  // Vocab derived from corpus after encoding
  const [vocabRef, setVocabRef] = useState<any>(null);

  async function handleTrain(text: string) {
    // Dispose old models
    MODEL_TYPES.forEach((t) => disposeModel(modelsRef.current[t] ?? null));
    modelsRef.current = {};
    cancelRef.current = false;

    setCorpus(text);

    // Adapt to device
    const adapted: Hyperparams = {
      ...params,
      hiddenUnits: deviceTier.hiddenUnits,
      epochs: deviceTier.epochs,
    };

    const dataset = encodeDataset(text, adapted.seqLen);
    setVocabRef(dataset.vocab);

    if (dataset.numSamples < 50) {
      alert("Not enough training sequences. Use longer text or shorter sequence length.");
      return;
    }

    // Build all three models
    const modelConfig = {
      seqLen: adapted.seqLen,
      vocabSize: dataset.vocab.size,
      hiddenUnits: adapted.hiddenUnits,
      learningRate: adapted.learningRate,
    };

    for (const type of MODEL_TYPES) {
      const model = buildModel(type, modelConfig);
      modelsRef.current[type] = model;
    }

    const paramCounts = Object.fromEntries(
      MODEL_TYPES.map((t) => [t, modelsRef.current[t]?.countParams() ?? 0])
    ) as Record<ModelType, number>;

    setPhase("training");
    setModelStates({
      rnn: { metrics: [], status: "training", paramCount: paramCounts.rnn, trainStartMs: Date.now(), trainTimeMs: 0 },
      lstm: { metrics: [], status: "training", paramCount: paramCounts.lstm, trainStartMs: Date.now(), trainTimeMs: 0 },
      gru: { metrics: [], status: "training", paramCount: paramCounts.gru, trainStartMs: Date.now(), trainTimeMs: 0 },
    });

    // Yield to React so it can paint the training UI before TF.js locks the thread
    await tf.nextFrame();
    await tf.nextFrame();

    const t0 = Date.now();

    // Interleaved training: run each model concurrently but each yields with tf.nextFrame
    await Promise.all(
      MODEL_TYPES.map((type) => {
        const model = modelsRef.current[type]!;
        return trainModel(
          model,
          type,
          dataset,
          {
            epochs: adapted.epochs,
            batchSize: deviceTier.batchSize,
            cancelled: () => cancelRef.current,
          },
          (t, metrics) => {
            setModelStates((prev) => ({
              ...prev,
              [t]: { ...prev[t], metrics: [...prev[t].metrics, metrics] },
            }));
          },
          (t) => {
            setModelStates((prev) => ({
              ...prev,
              [t]: {
                ...prev[t],
                status: cancelRef.current ? "cancelled" : "done",
                trainTimeMs: Date.now() - t0,
              },
            }));
          }
        );
      })
    );

    setPhase("done");
  }

  function handleCancel() {
    cancelRef.current = true;
    setPhase("done");
  }

  function handleReset() {
    MODEL_TYPES.forEach((t) => disposeModel(modelsRef.current[t] ?? null));
    modelsRef.current = {};
    cancelRef.current = false;
    setPhase("input");
    setVocabRef(null);
    setModelStates({
      rnn: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
      lstm: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
      gru: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    });
  }

  const modelBundles = MODEL_TYPES
    .filter((t) => modelsRef.current[t])
    .map((t) => ({ type: t, model: modelsRef.current[t]! }));

  const isTraining = phase === "training";

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {/* Nav */}
      <nav className="border-b border-[var(--border)] px-6 py-4 flex items-center justify-between sticky top-0 z-20"
        style={{ background: "rgba(10,10,15,0.9)", backdropFilter: "blur(12px)" }}>
        <div className="flex items-center gap-3">
          <Brain className="w-5 h-5 text-[var(--lstm)]" />
          <span className="font-display font-semibold text-base tracking-wide text-[var(--text-primary)]">
            Sequence Mind
          </span>
          <span className="hidden sm:block text-[var(--text-tertiary)] text-xs font-mono">
            RNN · LSTM · GRU
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className="text-[10px] font-mono px-2 py-1 rounded border"
            style={{ color: "#10B981", borderColor: "#10B98133", background: "#10B98111" }}
          >
            {deviceTier.label}
          </span>
          {phase !== "input" && (
            <button
              onClick={handleReset}
              className="text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] px-3 py-1 rounded transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </nav>

      {/* Hero */}
      {phase === "input" && (
        <div className="text-center py-16 px-6">
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[var(--text-primary)] mb-4 leading-tight">
            Watch Three AI Architectures<br />
            <span className="text-[var(--lstm)]">Race to Learn</span> Your Text
          </h1>
          <p className="text-[var(--text-secondary)] text-base max-w-xl mx-auto">
            The exact technology behind SwiftKey — live in your browser.
            Paste any text, train RNN, LSTM, and GRU simultaneously,
            watch their differences emerge in real time.
          </p>
          <div className="flex justify-center gap-6 mt-6">
            {MODEL_TYPES.map((t) => (
              <div key={t} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: MODEL_COLORS[t] }} />
                <span className="text-xs font-mono" style={{ color: MODEL_COLORS[t] }}>
                  {MODEL_LABELS[t]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main layout */}
      <div className="flex flex-1 max-w-7xl mx-auto w-full px-4 pb-16 gap-6">
        {/* Control rail */}
        <aside className="hidden lg:flex flex-col w-80 shrink-0 gap-6 sticky top-20 h-fit">
          <HyperparamPanel
            params={params}
            onChange={setParams}
            disabled={isTraining}
          />
        </aside>

        {/* Stage */}
        <main className="flex-1 flex flex-col gap-8">
          {/* Phase 1: Input */}
          <section
            className="rounded-xl border p-6"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <InputPanel onSubmit={handleTrain} disabled={isTraining} />
          </section>

          {/* Phase 2: Training */}
          {phase !== "input" && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)] tracking-wide uppercase">
                  02 — Training
                </h2>
                {isTraining && (
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-1.5 text-[var(--error)] text-xs font-mono border border-[var(--error)] px-3 py-1.5 rounded hover:bg-[var(--rnn-dim)] transition-colors"
                  >
                    <Square className="w-3 h-3" /> Stop
                  </button>
                )}
              </div>

              {/* 3-col training cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {MODEL_TYPES.map((type) => (
                  <TrainingCard
                    key={type}
                    type={type}
                    metrics={modelStates[type].metrics}
                    paramCount={modelStates[type].paramCount}
                    totalEpochs={deviceTier.epochs}
                    status={modelStates[type].status}
                  />
                ))}
              </div>

              {/* Battle loss curve */}
              <div
                className="rounded-xl border p-5"
                style={{ borderColor: "var(--border)", background: "var(--surface)" }}
              >
                <LossCurve
                  models={MODEL_TYPES.map((t) => ({ type: t, metrics: modelStates[t].metrics }))}
                  totalEpochs={deviceTier.epochs}
                />
              </div>

              {/* Report card (after training) */}
              {phase === "done" && (
                <ReportCard
                  models={MODEL_TYPES.map((t) => ({
                    type: t,
                    metrics: modelStates[t].metrics,
                    paramCount: modelStates[t].paramCount,
                    totalEpochs: deviceTier.epochs,
                    trainTimeMs: modelStates[t].trainTimeMs,
                  }))}
                />
              )}
            </section>
          )}

          {/* Phase 3: Generation */}
          {phase === "done" && vocabRef && modelBundles.length > 0 && (
            <section
              className="rounded-xl border p-6"
              style={{ borderColor: "var(--border)", background: "var(--surface)" }}
            >
              <GenerationPanel
                models={modelBundles}
                vocab={vocabRef}
                seqLen={params.seqLen}
                hiddenUnits={deviceTier.hiddenUnits}
              />
            </section>
          )}

          {/* Phase 4: Education */}
          <section
            className="rounded-xl border p-6"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <EducationSection />
          </section>
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-6 px-6 text-center">
        <p className="text-[var(--text-tertiary)] text-xs font-mono">
          Sequence Mind · Built with TensorFlow.js · Trains entirely in your browser · No data leaves your device
        </p>
      </footer>
    </div>
  );
}
