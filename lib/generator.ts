import * as tf from "@tensorflow/tfjs";
import { Vocabulary } from "./tokenizer";

export interface GenerationStep {
  char: string;
  probs: Float32Array;
  topProb: number;
}

function temperatureSample(probs: Float32Array, temperature: number): number {
  if (temperature <= 0.01) {
    // Greedy
    let maxIdx = 0;
    for (let i = 1; i < probs.length; i++) {
      if (probs[i] > probs[maxIdx]) maxIdx = i;
    }
    return maxIdx;
  }

  // Apply temperature
  const logits = Array.from(probs).map((p) => Math.log(Math.max(p, 1e-10)) / temperature);
  const maxLogit = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  const scaled = exps.map((e) => e / sum);

  // Multinomial sample
  const r = Math.random();
  let cumsum = 0;
  for (let i = 0; i < scaled.length; i++) {
    cumsum += scaled[i];
    if (r < cumsum) return i;
  }
  return scaled.length - 1;
}

function oneHotSeq(seq: number[], vocabSize: number): tf.Tensor3D {
  const encoded = seq.map((idx) => {
    const v = new Array(vocabSize).fill(0);
    v[idx] = 1;
    return v;
  });
  return tf.tensor3d([encoded]);
}

export async function* generateStream(
  model: tf.LayersModel,
  seed: string,
  vocab: Vocabulary,
  seqLen: number,
  length: number,
  temperature: number
): AsyncGenerator<GenerationStep> {
  // Build initial context from seed
  const context: number[] = [];
  for (const c of seed.toLowerCase()) {
    const idx = vocab.charToIdx.get(c);
    if (idx !== undefined) context.push(idx);
  }

  // Pad or trim to seqLen
  while (context.length < seqLen) context.unshift(0);
  const window = context.slice(-seqLen);

  for (let i = 0; i < length; i++) {
    const X = oneHotSeq(window, vocab.size);
    const predTensor = model.predict(X) as tf.Tensor2D;
    const probs = await predTensor.data() as Float32Array;
    predTensor.dispose();
    X.dispose();

    const nextIdx = temperatureSample(probs, temperature);
    const char = vocab.idxToChar.get(nextIdx) ?? "?";
    const topProb = probs[nextIdx];

    yield { char, probs, topProb };

    window.shift();
    window.push(nextIdx);

    await tf.nextFrame();
  }
}

// Detect repetition loop: if last 20 chars contain a repeated 4-char pattern
export function detectLoop(text: string): boolean {
  if (text.length < 20) return false;
  const tail = text.slice(-20);
  for (let len = 2; len <= 6; len++) {
    const pattern = tail.slice(-len);
    const repeats = tail.split(pattern).length - 1;
    if (repeats >= 4) return true;
  }
  return false;
}
