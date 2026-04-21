import * as tf from "@tensorflow/tfjs";
import { EncodedDataset } from "./tokenizer";
import { ModelType } from "./models";

export interface TrainingMetrics {
  epoch: number;
  trainLoss: number;
  valLoss: number;
  trainAcc: number;
  msPerEpoch: number;
}

export interface TrainingState {
  metrics: TrainingMetrics[];
  epoch: number;
  done: boolean;
  cancelled: boolean;
  paramCount: number;
}

export type MetricsCallback = (type: ModelType, metrics: TrainingMetrics) => void;
export type DoneCallback = (type: ModelType) => void;

function oneHotBatch(indices: number[], vocabSize: number): tf.Tensor2D {
  return tf.oneHot(tf.tensor1d(indices, "int32"), vocabSize) as tf.Tensor2D;
}

function integerEncodeBatch(seqs: number[][], vocabSize: number): tf.Tensor3D {
  const encoded = seqs.map((seq) =>
    seq.map((idx) => {
      const v = new Array(vocabSize).fill(0);
      v[idx] = 1;
      return v;
    })
  );
  return tf.tensor3d(encoded) as tf.Tensor3D;
}

export async function trainModel(
  model: tf.LayersModel,
  type: ModelType,
  dataset: EncodedDataset,
  config: {
    epochs: number;
    batchSize: number;
    cancelled: () => boolean;
  },
  onMetrics: MetricsCallback,
  onDone: DoneCallback
): Promise<void> {
  const { sequences, labels, vocab, numSamples } = dataset;
  const { epochs, batchSize, cancelled } = config;
  const vocabSize = vocab.size;

  // Shuffle and split 90/10
  const indices = tf.util.createShuffledIndices(numSamples);
  const splitAt = Math.floor(numSamples * 0.9);
  const trainIdx = Array.from(indices).slice(0, splitAt);
  const valIdx = Array.from(indices).slice(splitAt);

  const getXY = (idxs: number[]): [tf.Tensor3D, tf.Tensor2D] => {
    const seqs = idxs.map((i) => sequences[i]);
    const labs = idxs.map((i) => labels[i]);
    const X = integerEncodeBatch(seqs, vocabSize);
    const Y = oneHotBatch(labs, vocabSize);
    return [X, Y];
  };

  for (let epoch = 0; epoch < epochs; epoch++) {
    if (cancelled()) break;

    const t0 = performance.now();

    // Mini-batch train loop
    let totalLoss = 0;
    let totalAcc = 0;
    let batches = 0;

    for (let b = 0; b < trainIdx.length; b += batchSize) {
      if (cancelled()) break;
      const batchIdxs = trainIdx.slice(b, b + batchSize);
      const [X, Y] = getXY(batchIdxs);
      const result = await (model as any).trainOnBatch(X, Y) as number[];
      totalLoss += result[0];
      totalAcc += result[1] ?? 0;
      batches++;
      X.dispose();
      Y.dispose();
      await tf.nextFrame();
    }

    if (cancelled()) break;

    // Validation
    const [Xv, Yv] = getXY(valIdx);
    const valResult = model.evaluate(Xv, Yv, { batchSize: 128 }) as tf.Scalar[];
    const valLoss = (await valResult[0].data())[0];
    valResult.forEach((t) => t.dispose());
    Xv.dispose();
    Yv.dispose();

    const msPerEpoch = performance.now() - t0;
    const metrics: TrainingMetrics = {
      epoch,
      trainLoss: totalLoss / batches,
      valLoss,
      trainAcc: totalAcc / batches,
      msPerEpoch,
    };

    onMetrics(type, metrics);
    await tf.nextFrame();
  }

  onDone(type);
}
