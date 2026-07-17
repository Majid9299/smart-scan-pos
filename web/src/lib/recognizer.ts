import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";

let modelPromise: Promise<mobilenet.MobileNet> | null = null;

// Ships with the generic pretrained MobileNet (ImageNet's 1000 classes) as a
// placeholder recognizer. It runs fully on-device via WebGL/WASM and, once
// cached by the service worker, keeps working with zero connectivity.
//
// This is NOT a model trained on the company's own product catalog — that
// requires real product photos (see docs, phase 3: "train on 20-30 common
// products"). Swap `mobilenet.load()` below for `tf.loadGraphModel('/models/products/model.json')`
// once a custom model has been trained and converted to the TFJS format.
export async function loadRecognizer() {
  if (!modelPromise) {
    modelPromise = mobilenet.load({ version: 2, alpha: 1.0 });
  }
  return modelPromise;
}

export interface RecognitionGuess {
  label: string;
  confidence: number;
}

export async function recognizeFrame(
  video: HTMLVideoElement
): Promise<RecognitionGuess[]> {
  const model = await loadRecognizer();
  const predictions = await model.classify(video, 3);
  return predictions.map((p) => ({ label: p.className, confidence: p.probability }));
}

export function isBackendReady() {
  return tf.getBackend() !== undefined;
}
