"use client";
import { useState, useRef, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";
import InputPanel from "@/components/InputPanel";
import TrainingCard from "@/components/TrainingCard";
import LossCurve from "@/components/LossCurve";
import GenerationPanel from "@/components/GenerationPanel";
import ReportCard from "@/components/ReportCard";
import EducationSection from "@/components/EducationSection";
import ThemeToggle from "@/components/ThemeToggle";
import { encodeDataset } from "@/lib/tokenizer";
import { buildModel, disposeModel, ModelType } from "@/lib/models";
import { trainModel, TrainingMetrics } from "@/lib/trainer";
import { detectDeviceTier, detectDeviceTierAsync, DeviceTier, MODEL_COLORS, MODEL_LABELS } from "@/lib/utils";
import { Brain, RotateCcw, Cpu } from "lucide-react";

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

export default function Home() {
  const [phase, setPhase] = useState<AppPhase>("input");
  const [deviceTier, setDeviceTier] = useState<DeviceTier>(() => detectDeviceTier());
  const [vocabRef, setVocabRef] = useState<any>(null);

  const modelsRef = useRef<Partial<Record<ModelType, tf.LayersModel>>>({});
  const cancelRef = useRef(false);

  const [modelStates, setModelStates] = useState<Record<ModelType, ModelState>>({
    rnn:  { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    lstm: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    gru:  { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
  });

  useEffect(() => {
    detectDeviceTierAsync().then(setDeviceTier);
  }, []);

  async function handleTrain(text: string) {
    MODEL_TYPES.forEach((t) => disposeModel(modelsRef.current[t] ?? null));
    modelsRef.current = {};
    cancelRef.current = false;

    const dataset = encodeDataset(text, 40);
    setVocabRef(dataset.vocab);

    if (dataset.numSamples < 50) {
      alert("Not enough data. Use longer text.");
      return;
    }

    const cfg = {
      seqLen: 40,
      vocabSize: dataset.vocab.size,
      hiddenUnits: deviceTier.hiddenUnits,
      learningRate: 0.01,
    };

    for (const type of MODEL_TYPES) {
      modelsRef.current[type] = buildModel(type, cfg);
    }

    const paramCounts = Object.fromEntries(
      MODEL_TYPES.map((t) => [t, modelsRef.current[t]?.countParams() ?? 0])
    ) as Record<ModelType, number>;

    setPhase("training");
    setModelStates({
      rnn:  { metrics: [], status: "training", paramCount: paramCounts.rnn,  trainStartMs: Date.now(), trainTimeMs: 0 },
      lstm: { metrics: [], status: "training", paramCount: paramCounts.lstm, trainStartMs: Date.now(), trainTimeMs: 0 },
      gru:  { metrics: [], status: "training", paramCount: paramCounts.gru,  trainStartMs: Date.now(), trainTimeMs: 0 },
    });

    await tf.nextFrame();
    await tf.nextFrame();

    const t0 = Date.now();

    await Promise.all(
      MODEL_TYPES.map((type) =>
        trainModel(
          modelsRef.current[type]!,
          type,
          dataset,
          { epochs: deviceTier.epochs, batchSize: deviceTier.batchSize, cancelled: () => cancelRef.current },
          (t, metrics) => {
            setModelStates((prev) => ({
              ...prev,
              [t]: { ...prev[t], metrics: [...prev[t].metrics, metrics] },
            }));
          },
          (t) => {
            setModelStates((prev) => ({
              ...prev,
              [t]: { ...prev[t], status: cancelRef.current ? "cancelled" : "done", trainTimeMs: Date.now() - t0 },
            }));
          }
        )
      )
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
      rnn:  { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
      lstm: { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
      gru:  { metrics: [], status: "idle", paramCount: 0, trainStartMs: 0, trainTimeMs: 0 },
    });
  }

  const modelBundles = MODEL_TYPES
    .filter((t) => modelsRef.current[t])
    .map((t) => ({ type: t, model: modelsRef.current[t]! }));

  const isTraining = phase === "training";

  return (
    <>
      {/* ── Aurora background ── */}
      <div className="aurora" aria-hidden>
        <div className="aurora-orb orb-1" />
        <div className="aurora-orb orb-2" />
        <div className="aurora-orb orb-3" />
        <div className="aurora-orb orb-4" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* ── Nav ── */}
        <nav className="glass-nav sticky top-0 z-50 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "var(--lstm-a)", border: "1px solid var(--lstm-glow)" }}>
              <Brain className="w-4 h-4" style={{ color: "var(--lstm)" }} />
            </div>
            <span className="font-display font-semibold text-sm tracking-wider" style={{ color: "var(--text-1)" }}>
              Sequence Mind
            </span>
            <span className="hidden sm:block text-xs font-mono px-2 py-0.5 rounded" style={{ color: "var(--text-3)", background: "var(--surface)", border: "1px solid var(--border)" }}>
              v1.0
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-sm text-xs font-mono" style={{ color: deviceTier.label.includes("CPU") ? "var(--warn)" : "var(--success)" }}>
              <Cpu className="w-3 h-3" />
              {deviceTier.label}
            </div>

            {phase !== "input" && (
              <button
                onClick={handleReset}
                className="glass-sm flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono transition-all hover:scale-105 active:scale-95"
                style={{ color: "var(--text-2)" }}
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}

            <ThemeToggle />
          </div>
        </nav>

        {/* ── Main ── */}
        <main className="flex-1 flex flex-col items-center px-4 pb-20">

          {/* ── PHASE 1: INPUT ── */}
          {phase === "input" && (
            <>
              {/* Hero */}
              <div className="flex flex-col items-center text-center pt-20 pb-12 max-w-2xl mx-auto">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 text-xs font-mono glass" style={{ color: "var(--text-2)", border: "1px solid var(--border)" }}>
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "var(--gru)" }} />
                  Trains entirely in your browser · No data leaves your device
                </div>

                <h1 className="font-display text-4xl sm:text-5xl font-bold mb-5 leading-[1.1] gradient-text-hero">
                  Three Architectures.<br />One Text. Watch Them Compete.
                </h1>

                <p className="text-base mb-10" style={{ color: "var(--text-2)", lineHeight: 1.7 }}>
                  Paste any text. Three sequence models train simultaneously in your browser.
                  Watch their loss curves diverge, see gate activations light up, compare
                  generated completions side by side — and understand intuitively why
                  one architecture outperforms another.
                </p>

                {/* 3-step pills */}
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  {[
                    { n: "01", label: "Paste Text", color: "var(--rnn)" },
                    { n: "02", label: "Train Models", color: "var(--lstm)" },
                    { n: "03", label: "Compare Output", color: "var(--gru)" },
                  ].map((step, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-4 py-2 rounded-full glass text-xs font-mono" style={{ border: `1px solid ${step.color}44`, color: step.color }}>
                        <span className="font-bold">{step.n}</span>
                        <span style={{ color: "var(--text-2)" }}>{step.label}</span>
                      </div>
                      {i < 2 && <div className="w-6 h-px" style={{ background: "var(--border)" }} />}
                    </div>
                  ))}
                </div>

                {/* Model badges */}
                <div className="flex gap-3 mt-8">
                  {MODEL_TYPES.map((t) => (
                    <div key={t} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-sm text-xs font-mono" style={{ color: MODEL_COLORS[t], border: `1px solid ${MODEL_COLORS[t]}33` }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: MODEL_COLORS[t] }} />
                      {MODEL_LABELS[t]}
                    </div>
                  ))}
                </div>
              </div>

              {/* Input card */}
              <div className="w-full max-w-2xl">
                <div className="glass p-6 sm:p-8">
                  <InputPanel onSubmit={handleTrain} disabled={false} />
                </div>
              </div>
            </>
          )}

          {/* ── PHASE 2: TRAINING ── */}
          {phase !== "input" && (
            <div className="w-full max-w-5xl pt-8 flex flex-col gap-6">
              {/* Section header */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-mono mb-1" style={{ color: "var(--text-3)" }}>STEP 02 OF 03</div>
                  <h2 className="font-display text-xl font-semibold" style={{ color: "var(--text-1)" }}>
                    {isTraining ? "Training in Progress" : "Training Complete"}
                  </h2>
                </div>
                {isTraining && (
                  <button
                    onClick={handleCancel}
                    className="glass-sm px-4 py-2 text-xs font-mono transition-all hover:scale-105"
                    style={{ color: "var(--error)", border: "1px solid var(--error)44" }}
                  >
                    Stop Training
                  </button>
                )}
              </div>

              {/* Bento grid — 3 model cards */}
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

              {/* Loss curve — full width */}
              <div className="glass p-6">
                <LossCurve
                  models={MODEL_TYPES.map((t) => ({ type: t, metrics: modelStates[t].metrics }))}
                  totalEpochs={deviceTier.epochs}
                />
              </div>

              {/* Report card — after done */}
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
            </div>
          )}

          {/* ── PHASE 3: GENERATION ── */}
          {phase === "done" && vocabRef && modelBundles.length > 0 && (
            <div className="w-full max-w-5xl pt-6">
              <div className="flex items-center gap-3 mb-6">
                <div>
                  <div className="text-xs font-mono mb-1" style={{ color: "var(--text-3)" }}>STEP 03 OF 03</div>
                  <h2 className="font-display text-xl font-semibold" style={{ color: "var(--text-1)" }}>Generate & Compare</h2>
                </div>
              </div>
              <div className="glass p-6">
                <GenerationPanel
                  models={modelBundles}
                  vocab={vocabRef}
                  seqLen={40}
                  hiddenUnits={deviceTier.hiddenUnits}
                />
              </div>
            </div>
          )}

          {/* ── EDUCATION ── */}
          <div className="w-full max-w-5xl pt-10">
            <div className="glass p-6 sm:p-8">
              <EducationSection />
            </div>
          </div>

        </main>

        {/* ── Footer ── */}
        <footer className="text-center py-8 px-6" style={{ borderTop: "1px solid var(--border)" }}>
          <p className="text-xs font-mono" style={{ color: "var(--text-3)" }}>
            Sequence Mind · TensorFlow.js · Trains in browser · Zero server · Zero data collection
          </p>
        </footer>
      </div>
    </>
  );
}
