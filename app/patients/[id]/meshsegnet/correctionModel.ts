// Runs the learned per-cell tooth/gingiva correction model: a small
// gradient-boosted-tree classifier trained offline on six real jaws across
// three independent patients (Fortas, Cronnier, Sivaprakasam), using only
// generic per-cell features -- raw ONNX tooth probability, margin-line
// prediction, arch-relative height, normal orientation, local curvature,
// local relative height, mesh-adjacency degree. No absolute position and
// no patient/region lookup at inference time.
//
// Replaces the two fixed-weight heuristic nudges previously applied here
// (a geometric "toothness" prior and a margin-line prior, each a hand-
// picked constant) with one calibrated correction learned from data.
// Validated with each patient held completely out of training
// (leave-one-patient-out): generalizes to a patient's own known defect
// region even when that patient never appeared in training.
import type * as OrtNamespace from "onnxruntime-web";

const MODEL_URL = "/models/correction_model.onnx";
const FEATURE_COUNT = 7;

let sessionPromise: Promise<OrtNamespace.InferenceSession> | null = null;

function getSession(ort: typeof OrtNamespace): Promise<OrtNamespace.InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create(MODEL_URL, {
      executionProviders: ["wasm"],
      graphOptimizationLevel: "all",
    });
  }
  return sessionPromise;
}

/**
 * `features` must be exactly, in this order: pToothRaw, marginLinePrediction,
 * heightFraction, normalZ, localCurvature, localRelHeight, neighborCount --
 * matching the offline training feature order exactly. Returns the
 * corrected per-cell probability of "tooth".
 */
export async function runCorrectionModel(
  ort: typeof OrtNamespace,
  nCells: number,
  features: Float64Array[]
): Promise<Float64Array> {
  const session = await getSession(ort);
  const input = new Float32Array(nCells * FEATURE_COUNT);
  for (let i = 0; i < nCells; i++) {
    for (let f = 0; f < FEATURE_COUNT; f++) {
      input[i * FEATURE_COUNT + f] = features[f][i];
    }
  }
  const tensor = new ort.Tensor("float32", input, [nCells, FEATURE_COUNT]);
  const results = await session.run({ input: tensor });
  const probabilities = results.probabilities.data as Float32Array; // [nCells, 2]
  const pTooth = new Float64Array(nCells);
  for (let i = 0; i < nCells; i++) pTooth[i] = probabilities[i * 2 + 1];
  return pTooth;
}
