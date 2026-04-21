export interface Vocabulary {
  chars: string[];
  charToIdx: Map<string, number>;
  idxToChar: Map<number, string>;
  size: number;
}

export interface EncodedDataset {
  vocab: Vocabulary;
  sequences: number[][];   // integer-encoded input sequences
  labels: number[];        // next-char indices
  numSamples: number;
}

export function buildVocab(text: string): Vocabulary {
  const chars = Array.from(new Set(text.split(""))).sort();
  const charToIdx = new Map<string, number>();
  const idxToChar = new Map<number, string>();
  chars.forEach((c, i) => {
    charToIdx.set(c, i);
    idxToChar.set(i, c);
  });
  return { chars, charToIdx, idxToChar, size: chars.length };
}

export function preprocessText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\x20-\x7e\n]/g, "")   // strip non-ASCII printable
    .replace(/\s+/g, " ")
    .trim();
}

export function encodeDataset(text: string, seqLen: number): EncodedDataset {
  const clean = preprocessText(text);
  const vocab = buildVocab(clean);
  const sequences: number[][] = [];
  const labels: number[] = [];

  for (let i = 0; i + seqLen < clean.length; i++) {
    const seq = clean.slice(i, i + seqLen).split("").map((c) => vocab.charToIdx.get(c) ?? 0);
    const label = vocab.charToIdx.get(clean[i + seqLen]) ?? 0;
    sequences.push(seq);
    labels.push(label);
  }

  return { vocab, sequences, labels, numSamples: sequences.length };
}

export function validateText(text: string): { ok: boolean; error?: string; warn?: string } {
  const clean = preprocessText(text);
  if (clean.length === 0) return { ok: false, error: "Empty input." };
  if (clean.length < 200) return { ok: false, error: "Too short. Model won't learn meaningful patterns. Add more text (min 200 chars)." };
  if (clean.length > 2000) return { ok: false, error: "Too long. Trim to 2000 chars for browser performance." };
  const unique = new Set(clean.split("")).size;
  if (unique < 10) return { ok: false, error: "Text too repetitive. Models need variety to learn (need 10+ unique characters)." };
  return { ok: true };
}
