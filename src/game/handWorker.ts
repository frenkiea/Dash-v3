// handWorker.ts - Chạy MediaPipe tìm bàn tay trong một luồng riêng (Web Worker),
// để game vẽ hình không bị khựng trong lúc AI xử lý ảnh webcam.
//
// Luồng chính gửi:   { type: 'init' }                         -> nạp MediaPipe
//                    { type: 'detect', bitmap, ts }            -> tìm tay trong 1 khung hình
// Worker trả về:     { type: 'ready', delegate: 'GPU' | 'CPU' } hoặc { type: 'error', message }
//                    { type: 'result', landmarks, handedness }

const MEDIAPIPE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

interface WorkerScope {
  postMessage: (message: unknown) => void;
  onmessage: ((event: MessageEvent) => void) | null;
}

const scope = self as unknown as WorkerScope;

let delegateUsed = 'CPU';   // báo cho luồng chính biết đang chạy bằng GPU hay CPU

let landmarker: {
  detectForVideo: (image: ImageBitmap, timestampMs: number) => {
    landmarks?: unknown[];
    handedness?: unknown[];
    handednesses?: unknown[];
  };
} | null = null;

async function init(): Promise<void> {
  const mediapipe = await import(/* @vite-ignore */ MEDIAPIPE_URL);
  const vision = await mediapipe.FilesetResolver.forVisionTasks(WASM_URL);

  const commonOpts = {
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: 0.45,
    minHandPresenceConfidence: 0.45,
    minTrackingConfidence: 0.45,
  };

  try {
    // Thử GPU trước (nhanh hơn), máy không hỗ trợ thì dùng CPU
    // Trong worker không có trang web để MediaPipe tự tạo canvas cho GPU,
    // nên phải đưa sẵn một OffscreenCanvas. Thiếu dòng này GPU hỏng và tụt xuống CPU (chậm ~6 lần).
    landmarker = await mediapipe.HandLandmarker.createFromOptions(vision, {
      ...commonOpts,
      canvas: new OffscreenCanvas(1, 1),
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
    });
    delegateUsed = 'GPU';
  } catch {
    landmarker = await mediapipe.HandLandmarker.createFromOptions(vision, {
      ...commonOpts,
      baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
    });
  }
}

scope.onmessage = async (event: MessageEvent) => {
  const message = event.data;

  if (message.type === 'init') {
    try {
      await init();
      scope.postMessage({ type: 'ready', delegate: delegateUsed });
    } catch (err) {
      scope.postMessage({ type: 'error', message: String(err) });
    }
    return;
  }

  if (message.type === 'detect') {
    const bitmap: ImageBitmap = message.bitmap;
    let landmarks: unknown[] = [];
    let handedness: unknown[] = [];
    if (landmarker) {
      try {
        const result = landmarker.detectForVideo(bitmap, message.ts);
        landmarks = result.landmarks ?? [];
        handedness = result.handedness ?? result.handednesses ?? [];
      } catch {
        // khung hình lỗi -> trả về "không thấy tay"
      }
    }
    bitmap.close(); // giải phóng bộ nhớ ảnh
    scope.postMessage({ type: 'result', landmarks, handedness });
  }
};
