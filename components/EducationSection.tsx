"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const CARDS = [
  {
    id: "rnn", title: "SimpleRNN", subtitle: "The original sequence model",
    color: "#FF4D6D",
    equation: "hₜ = tanh(Wₕ · hₜ₋₁ + Wₓ · xₜ + b)",
    problem: "Gradient vanishes. At each step the gradient is multiplied by Wₕᵀ. Over 40 timesteps: if |eigenvalues| < 1, it collapses to zero. The model literally cannot remember what happened 15+ characters ago.",
    strength: "Fast — fewest parameters. Works well on short sequences and simple repeating patterns like structured verse or templated text.",
    tradeoff: "Memory depth: ~10–15 chars. Beyond that, context is lost.",
    deployments: [
      { usecase: "Short-sequence autocomplete", note: "Fast inference, low latency" },
      { usecase: "Keystroke prediction (simple)", note: "Sufficient for 1-word context" },
      { usecase: "Real-time sensor classification", note: "CPU-friendly" },
    ],
  },
  {
    id: "lstm", title: "LSTM", subtitle: "Long Short-Term Memory (1997)",
    color: "#818CF8",
    equation: "fₜ=σ(Wf·[hₜ₋₁,xₜ]+bf) · Cₜ=fₜ⊙Cₜ₋₁+iₜ⊙tanh(Wc·[hₜ₋₁,xₜ]+bc) · hₜ=oₜ⊙tanh(Cₜ)",
    problem: "RNN's vanishing gradient. The solution: a persistent cell state Cₜ updated additively (not multiplicatively). Gradients flow through this highway without decay — the model can remember across hundreds of steps.",
    strength: "Best at long-range dependencies. Subject-verb agreement across 50+ words, nested code structures, complex clause relationships. The 4 gate matrices are expensive but pay off on complex corpora.",
    tradeoff: "4× more parameters than RNN. Training is slower. Often overkill for simple patterns.",
    deployments: [
      { usecase: "Email & document completion", note: "Long-context coherence" },
      { usecase: "Code generation (character-level)", note: "Indent/structure memory" },
      { usecase: "Log anomaly detection", note: "Sequential pattern memory" },
    ],
  },
  {
    id: "gru", title: "GRU", subtitle: "Gated Recurrent Unit (2014)",
    color: "#2DD4BF",
    equation: "zₜ=σ(Wz·[hₜ₋₁,xₜ]) · rₜ=σ(Wr·[hₜ₋₁,xₜ]) · hₜ=(1−zₜ)⊙hₜ₋₁+zₜ⊙tanh(W·[rₜ⊙hₜ₋₁,xₜ])",
    problem: "LSTM's complexity. GRU merges cell state and hidden state into one — the update gate zₜ decides how much past to keep (replaces forget + input gate). Result: same expressive power, 33% fewer parameters.",
    strength: "Trains ~30% faster than LSTM. Matches LSTM accuracy on most character-level tasks. Preferred when compute budget is limited or real-time inference is required.",
    tradeoff: "Slightly less capacity on very long sequences (>100 steps). The merged state can be limiting for deeply nested structure.",
    deployments: [
      { usecase: "On-device keyboard prediction", note: "Low latency, mobile-friendly" },
      { usecase: "Speech-to-text decoding", note: "Real-time constraint" },
      { usecase: "IoT anomaly detection", note: "Edge compute friendly" },
    ],
  },
];

export default function EducationSection() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="text-xs font-mono mb-1 uppercase tracking-wider" style={{ color: "var(--text-3)" }}>Architecture Deep Dive</div>
        <h2 className="font-display text-xl font-semibold" style={{ color: "var(--text-1)" }}>
          Why Do They Behave Differently?
        </h2>
        <p className="text-sm mt-1" style={{ color: "var(--text-2)" }}>
          The math behind what you just observed. Click any architecture to expand.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {CARDS.map((card) => (
          <div
            key={card.id}
            className="rounded-2xl overflow-hidden transition-all duration-200"
            style={{
              background: "var(--surface)",
              border: `1px solid ${open === card.id ? card.color + "55" : "var(--border)"}`,
              boxShadow: open === card.id ? `0 0 24px ${card.color}18` : "none",
            }}
          >
            {/* Accordion header */}
            <button
              onClick={() => setOpen(open === card.id ? null : card.id)}
              className="w-full flex items-center justify-between px-5 py-4 text-left"
            >
              <div className="flex items-center gap-4">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-display text-base font-bold shrink-0"
                  style={{ background: `${card.color}18`, color: card.color, border: `1px solid ${card.color}33` }}
                >
                  {card.title[0]}
                </div>
                <div>
                  <div className="font-display text-sm font-semibold" style={{ color: card.color }}>{card.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>{card.subtitle}</div>
                </div>
              </div>
              <ChevronDown
                className={cn("w-4 h-4 shrink-0 transition-transform duration-200", open === card.id && "rotate-180")}
                style={{ color: card.color }}
              />
            </button>

            {open === card.id && (
              <div className="px-5 pb-5 flex flex-col gap-5" style={{ borderTop: "1px solid var(--border)" }}>
                {/* Equation */}
                <div className="mt-4 p-4 rounded-xl font-mono text-[11px] leading-relaxed break-all" style={{ background: "rgba(0,0,0,0.25)", color: card.color, border: `1px solid ${card.color}22` }}>
                  {card.equation}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3 rounded-xl" style={{ background: "rgba(248,113,113,0.06)", border: "1px solid rgba(248,113,113,0.15)" }}>
                    <p className="text-[9px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--error)" }}>The Problem It Solves</p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>{card.problem}</p>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: "rgba(52,211,153,0.06)", border: "1px solid rgba(52,211,153,0.15)" }}>
                    <p className="text-[9px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--success)" }}>Strength</p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>{card.strength}</p>
                  </div>
                  <div className="p-3 rounded-xl" style={{ background: "rgba(251,191,36,0.06)", border: "1px solid rgba(251,191,36,0.15)" }}>
                    <p className="text-[9px] font-mono uppercase tracking-wider mb-1.5" style={{ color: "var(--warn)" }}>Tradeoff</p>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>{card.tradeoff}</p>
                  </div>
                </div>

                {/* Deployments — generic, no brand names */}
                <div>
                  <p className="text-[9px] font-mono uppercase tracking-wider mb-2.5" style={{ color: "var(--text-3)" }}>Where This Architecture Is Used In Production</p>
                  <div className="flex flex-col gap-2">
                    {card.deployments.map((d, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg" style={{ background: `${card.color}0a`, border: `1px solid ${card.color}1a` }}>
                        <span className="text-xs font-semibold" style={{ color: "var(--text-1)" }}>{d.usecase}</span>
                        <span className="text-[10px] font-mono" style={{ color: "var(--text-3)" }}>{d.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
