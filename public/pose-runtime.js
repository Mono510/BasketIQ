import { FilesetResolver, ObjectDetector, PoseLandmarker } from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs';

const wasm = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const model = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
const ballModel = 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite';
const getFiles = () => FilesetResolver.forVisionTasks(wasm);

window.basketIQCreatePoseLandmarker = async () => {
  const files = await getFiles();
  return PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: model, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numPoses: 1,
  });
};

window.basketIQCreateBallDetector = async () => {
  const files = await getFiles();
  return ObjectDetector.createFromOptions(files, {
    baseOptions: { modelAssetPath: ballModel, delegate: 'CPU' },
    runningMode: 'VIDEO',
    categoryAllowlist: ['sports ball'],
    scoreThreshold: 0.12,
    maxResults: 3,
  });
};
