import * as tf from "@tensorflow/tfjs";

export type ModelType = "rnn" | "lstm" | "gru";

export interface ModelConfig {
  seqLen: number;
  vocabSize: number;
  hiddenUnits: number;
  learningRate: number;
}

export function buildModel(type: ModelType, config: ModelConfig): tf.LayersModel {
  const { seqLen, vocabSize, hiddenUnits, learningRate } = config;
  const model = tf.sequential();

  const inputShape: [number, number] = [seqLen, vocabSize];

  if (type === "rnn") {
    model.add(tf.layers.simpleRNN({
      units: hiddenUnits,
      inputShape,
      returnSequences: false,
      kernelInitializer: "glorotUniform",
      recurrentInitializer: "glorotUniform",
    }));
  } else if (type === "lstm") {
    model.add(tf.layers.lstm({
      units: hiddenUnits,
      inputShape,
      returnSequences: false,
      kernelInitializer: "glorotUniform",
      recurrentInitializer: "glorotUniform",
    }));
  } else {
    model.add(tf.layers.gru({
      units: hiddenUnits,
      inputShape,
      returnSequences: false,
      kernelInitializer: "glorotUniform",
      recurrentInitializer: "glorotUniform",
    }));
  }

  model.add(tf.layers.dense({ units: vocabSize, activation: "softmax" }));

  model.compile({
    optimizer: tf.train.adam(learningRate),
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });

  return model;
}

export function countParams(model: tf.LayersModel): number {
  return model.countParams();
}

export function disposeModel(model: tf.LayersModel | null) {
  if (model) model.dispose();
}
