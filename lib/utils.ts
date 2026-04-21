import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface DeviceTier {
  label: string;
  hiddenUnits: number;
  epochs: number;
  batchSize: number;
}

export async function detectDeviceTierAsync(): Promise<DeviceTier> {
  if (typeof navigator === "undefined") {
    return { label: "Desktop GPU", hiddenUnits: 64, epochs: 30, batchSize: 32 };
  }

  // Check WebGL availability
  let hasWebGL = false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    hasWebGL = !!gl;
  } catch {
    hasWebGL = false;
  }

  const mem = (navigator as any).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;
  const isMobile = mem < 4 || cores < 4;

  if (!hasWebGL) {
    return { label: "CPU (no GPU)", hiddenUnits: 32, epochs: 15, batchSize: 16 };
  }
  if (isMobile) {
    return { label: "Mobile GPU", hiddenUnits: 48, epochs: 20, batchSize: 24 };
  }
  return { label: "Desktop GPU", hiddenUnits: 64, epochs: 30, batchSize: 32 };
}

export function detectDeviceTier(): DeviceTier {
  // Sync fallback — async version preferred, this is used for SSR
  return { label: "Desktop GPU", hiddenUnits: 64, epochs: 30, batchSize: 32 };
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export const MODEL_COLORS = {
  rnn: "#EF4444",
  lstm: "#8B5CF6",
  gru: "#14B8A6",
} as const;

export const MODEL_LABELS = {
  rnn: "RNN",
  lstm: "LSTM",
  gru: "GRU",
} as const;
