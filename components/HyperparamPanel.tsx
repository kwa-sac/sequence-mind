"use client";
import { cn } from "@/lib/utils";

export interface Hyperparams {
  seqLen: number;
  hiddenUnits: number;
  learningRate: number;
  epochs: number;
}

interface SliderDef {
  key: keyof Hyperparams;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  hint: string;
}

const SLIDERS: SliderDef[] = [
  {
    key: "seqLen",
    label: "Sequence Length",
    min: 10,
    max: 80,
    step: 5,
    format: (v) => `${v}`,
    hint: "How many characters the model sees before predicting the next. Longer = more context, harder to train.",
  },
  {
    key: "hiddenUnits",
    label: "Hidden Units",
    min: 32,
    max: 256,
    step: 32,
    format: (v) => `${v}`,
    hint: "Model capacity. More units = can learn more complex patterns, but trains slower.",
  },
  {
    key: "learningRate",
    label: "Learning Rate",
    min: 0.001,
    max: 0.1,
    step: 0.001,
    format: (v) => v.toFixed(3),
    hint: "Too high → unstable loss (NaN). Too low → slow convergence. Adam handles most of this.",
  },
  {
    key: "epochs",
    label: "Epochs",
    min: 10,
    max: 100,
    step: 5,
    format: (v) => `${v}`,
    hint: "How many times models iterate through all training sequences. Early stopping can end earlier.",
  },
];

interface Props {
  params: Hyperparams;
  onChange: (params: Hyperparams) => void;
  disabled?: boolean;
}

export default function HyperparamPanel({ params, onChange, disabled }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[var(--text-secondary)]">
        Hyperparameters
      </h3>
      {SLIDERS.map(({ key, label, min, max, step, format, hint }) => (
        <div key={key} className="flex flex-col gap-1.5">
          <div className="flex justify-between">
            <span className="text-[11px] font-mono text-[var(--text-primary)]">{label}</span>
            <span className="text-[11px] font-mono text-[var(--lstm)]">{format(params[key])}</span>
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={params[key]}
            disabled={disabled}
            onChange={(e) =>
              onChange({ ...params, [key]: parseFloat(e.target.value) })
            }
            className={cn("w-full accent-[#8B5CF6]", disabled && "opacity-40 cursor-not-allowed")}
          />
          <p className="text-[10px] text-[var(--text-tertiary)] leading-relaxed">{hint}</p>
        </div>
      ))}
    </div>
  );
}
