"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

interface Card {
  id: string;
  title: string;
  color: string;
  equation: string;
  why: string;
  when: string;
  realWorld: string;
}

const CARDS: Card[] = [
  {
    id: "rnn",
    title: "SimpleRNN",
    color: "#EF4444",
    equation: "h_t = tanh(W_h · h_{t-1} + W_x · x_t + b)",
    why: "Gradient vanishes because it's multiplied by W_h^T at every timestep. After 40 steps: W_h^40 → 0 (if |eigenvalues| < 1) or ∞ (if > 1). The model literally forgets.",
    when: "Short sequences (< 20 chars), simple repeating patterns. Song lyrics, basic autocomplete. Fast — 3× fewer params than LSTM.",
    realWorld: "Early phone keyboards (pre-2015), simple autocomplete, sentiment analysis on short reviews.",
  },
  {
    id: "lstm",
    title: "LSTM",
    color: "#8B5CF6",
    equation: "f_t = σ(W_f·[h_{t-1},x_t]+b_f) · i_t = σ(W_i·[h_{t-1},x_t]+b_i) · C_t = f_t⊙C_{t-1} + i_t⊙tanh(W_C·[h_{t-1},x_t]+b_C)",
    why: "Cell state C_t is updated additively (addition, not multiplication). Gradient flows through the additive highway without decay. Gates learn what to keep and what to forget explicitly.",
    when: "Long sequences, complex dependencies, when accuracy matters more than speed. Email completion, code generation, speech recognition.",
    realWorld: "Gmail Smart Compose, DeepLog (log anomaly detection), early Google Translate, DeepSpeech.",
  },
  {
    id: "gru",
    title: "GRU",
    color: "#14B8A6",
    equation: "z_t = σ(W_z·[h_{t-1},x_t]) · r_t = σ(W_r·[h_{t-1},x_t]) · h_t = (1-z_t)⊙h_{t-1} + z_t⊙tanh(W·[r_t⊙h_{t-1},x_t])",
    why: "Merges cell state into hidden state. Update gate z_t decides how much past to keep — same idea as LSTM's forget+input gates combined. 33% fewer parameters → trains faster, same accuracy on most tasks.",
    when: "Mobile, real-time, small corpus, when latency matters. GRU trains ~30% faster than LSTM with comparable coherence.",
    realWorld: "SwiftKey keyboard (GRU, on-device), Mozilla DeepSpeech v2, music generation, anomaly detection in IoT.",
  },
];

export default function EducationSection() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-display text-base font-semibold text-[var(--text-primary)] tracking-wide uppercase">
        04 — Architecture Deep Dive
      </h2>
      <p className="text-[var(--text-secondary)] text-xs">
        Click any card to expand the math and intuition behind each architecture.
      </p>

      {CARDS.map((card) => (
        <div
          key={card.id}
          className="rounded-lg border overflow-hidden"
          style={{
            borderColor: open === card.id ? card.color : "var(--border)",
            background: "var(--surface)",
          }}
        >
          <button
            onClick={() => setOpen(open === card.id ? null : card.id)}
            className="w-full flex items-center justify-between px-4 py-3 text-left"
          >
            <span className="font-display text-sm font-semibold" style={{ color: card.color }}>
              {card.title}
            </span>
            <ChevronDown
              className={cn(
                "w-4 h-4 transition-transform duration-200",
                open === card.id && "rotate-180"
              )}
              style={{ color: card.color }}
            />
          </button>

          {open === card.id && (
            <div className="px-4 pb-4 flex flex-col gap-4 border-t border-[var(--border)]">
              {/* Equation */}
              <div className="mt-3 p-3 rounded font-mono text-xs leading-relaxed break-all"
                style={{ background: "var(--surface-2)", color: card.color }}>
                {card.equation}
              </div>

              {/* Why */}
              <div>
                <p className="text-[10px] font-mono uppercase text-[var(--text-tertiary)] mb-1">
                  Why it works (or doesn't)
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{card.why}</p>
              </div>

              {/* When to use */}
              <div>
                <p className="text-[10px] font-mono uppercase text-[var(--text-tertiary)] mb-1">
                  When to use
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{card.when}</p>
              </div>

              {/* Real world */}
              <div>
                <p className="text-[10px] font-mono uppercase text-[var(--text-tertiary)] mb-1">
                  Real-world deployments
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{card.realWorld}</p>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Deployment map */}
      <div className="rounded-lg border border-[var(--border)] p-4 mt-2" style={{ background: "var(--surface)" }}>
        <p className="text-[10px] font-mono uppercase text-[var(--text-tertiary)] mb-3">
          Real-World Deployment Map
        </p>
        <div className="grid grid-cols-2 gap-3 text-xs">
          {[
            { app: "SwiftKey", arch: "GRU", use: "Mobile keyboard", color: "#14B8A6" },
            { app: "Gmail Smart Compose", arch: "LSTM", use: "Email completion", color: "#8B5CF6" },
            { app: "DeepSpeech", arch: "GRU", use: "Speech recognition", color: "#14B8A6" },
            { app: "DeepLog", arch: "LSTM", use: "Log anomaly detection", color: "#8B5CF6" },
          ].map(({ app, arch, use, color }) => (
            <div key={app} className="flex flex-col gap-0.5 p-2 rounded" style={{ background: "var(--surface-2)" }}>
              <span className="font-display text-[11px] font-semibold text-[var(--text-primary)]">{app}</span>
              <span className="font-mono text-[10px]" style={{ color }}>{arch}</span>
              <span className="text-[10px] text-[var(--text-tertiary)]">{use}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
