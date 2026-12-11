import type { GestureActionCode, GestureActionName, GestureBrainState, HandLandmark } from './types';

const MEDIAPIPE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

// 320x240 keeps exact 4:3 training ratio while cutting MediaPipe upload/resize cost by 4x!
const INFER_WIDTH = 320;
const INFER_HEIGHT = 240;
const CAMERA_WIDTH = 640;
const CAMERA_HEIGHT = 480;

const CONTROL_HAND = 'Right';
const SWAP_HANDEDNESS = true;
const WRIST = 0;

// Exact V2 GestureBrain noise-filtering thresholds
const CONFIDENCE_THRESHOLD = 0.8;
const STABLE_FRAMES = 2;
const INSTANT_CONFIDENCE = 0.95;
// Chạy, Nhảy đôi (2 ngón), Lép xuống (Xòe tay) được nhận ngay ở >=95%;
// Giống bản v1 cũ: Nhảy 1 lần (1 ngón) cũng được nhận ngay ở >=95%. Chỉ Tạm dừng / Tiếp tục luôn chờ đủ STABLE_FRAMES.
const INSTANT_ALLOWED = [true, true, true, true, false, false];

const ACTION_RUN: GestureActionCode = 0;
const ACTION_JUMP: GestureActionCode = 1;
const ACTION_DOUBLE_JUMP: GestureActionCode = 2;
const ACTION_DUCK: GestureActionCode = 3;
const ACTION_PAUSE: GestureActionCode = 4;
const ACTION_RESUME: GestureActionCode = 5;
const ACTION_NAMES: GestureActionName[] = [
  'run',
  'jump',
  'double_jump',
  'duck',
  'pause',
  'resume',
];

const CLASS_NAMES = [
  'Chạy',
  '1 ngón',
  '2 ngón',
  'Xòe tay',
  'Ngón cái xuống',
  'Ngón cái lên',
];
const CLASS_ACTIONS: GestureActionCode[] = [
  ACTION_RUN,
  ACTION_JUMP,
  ACTION_DOUBLE_JUMP,
  ACTION_DUCK,
  ACTION_PAUSE,
  ACTION_RESUME,
];

interface NetworkWeights {
  'layer1.weight': number[][];
  'layer1.bias': number[];
  'layer2.weight': number[][];
  'layer2.bias': number[];
  'output.weight': number[][];
  'output.bias': number[];
}

export type CameraStage = 'idle' | 'requesting_camera' | 'loading_ai' | 'ready';

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export interface CameraErrorInfo {
  code: string;
  message: string;
  hint: string;
  inIframe: boolean;
}

// Mỗi ngón: [gốc, khớp giữa, đầu ngón] theo số thứ tự điểm MediaPipe (giống train_v23.py)
const FINGERS = [
  [1, 2, 4],
  [5, 6, 8],
  [9, 10, 12],
  [13, 14, 16],
  [17, 18, 20],
];
const MIDDLE_BASE = 9;

function normalize(values: number[]): number[] {
  let maxValue = 0;
  for (const value of values) {
    const abs = Math.abs(value);
    if (abs > maxValue) maxValue = abs;
  }
  if (maxValue === 0) maxValue = 1;
  const result: number[] = [];
  for (const value of values) {
    result.push(value / maxValue);
  }
  return result;
}

function landmarksToFeatures(landmarks: HandLandmark[]): number[] {
  // Bước 1 (giống v1): trừ cổ tay rồi chuẩn hoá -> 42 số
  const wristX = landmarks[WRIST].x;
  const wristY = landmarks[WRIST].y;
  const relativeValues: number[] = [];
  for (const point of landmarks) {
    relativeValues.push(point.x - wristX);
    relativeValues.push(point.y - wristY);
  }
  const raw = normalize(relativeValues);

  // Bước 2: hướng ban đầu cổ tay -> điểm 9 (2 số cos, sin)
  const dx = raw[2 * MIDDLE_BASE];
  const dy = raw[2 * MIDDLE_BASE + 1];
  const angleNow = Math.atan2(dy, dx);
  const cosDir = Math.cos(angleNow);
  const sinDir = Math.sin(angleNow);

  // Bước 3: xoay cho điểm 9 chỉ thẳng lên (góc -pi/2), rồi chuẩn hoá lại -> 42 số
  const turn = -Math.PI / 2 - angleNow;
  const cosTurn = Math.cos(turn);
  const sinTurn = Math.sin(turn);
  const rotatedValues: number[] = [];
  for (let i = 0; i < 21; i++) {
    const x = raw[2 * i];
    const y = raw[2 * i + 1];
    rotatedValues.push(x * cosTurn - y * sinTurn);
    rotatedValues.push(x * sinTurn + y * cosTurn);
  }
  const rotated = normalize(rotatedValues);

  // Bước 4: độ duỗi 5 ngón = cos góc giữa (gốc -> khớp) và (khớp -> đầu ngón)
  const straightness: number[] = [];
  for (const finger of FINGERS) {
    const base = finger[0];
    const joint = finger[1];
    const tip = finger[2];
    const ax = raw[2 * joint] - raw[2 * base];
    const ay = raw[2 * joint + 1] - raw[2 * base + 1];
    const bx = raw[2 * tip] - raw[2 * joint];
    const by = raw[2 * tip + 1] - raw[2 * joint + 1];
    const lengths = Math.sqrt(ax * ax + ay * ay) * Math.sqrt(bx * bx + by * by);
    straightness.push((ax * bx + ay * by) / Math.max(lengths, 1e-6));
  }

  // 42 số đã xoay + 2 số hướng + 5 số độ duỗi = 49 số (đúng thứ tự lúc train)
  const features: number[] = [];
  for (const value of rotated) features.push(value);
  features.push(cosDir);
  features.push(sinDir);
  for (const value of straightness) features.push(value);
  return features;
}

function linear(input: number[], weight: number[][], bias: number[]): number[] {
  const output: number[] = [];
  for (let o = 0; o < weight.length; o++) {
    const row = weight[o];
    let sum = bias[o];
    for (let i = 0; i < row.length; i++) {
      sum += row[i] * input[i];
    }
    output.push(sum);
  }
  return output;
}

function relu(values: number[]): number[] {
  return values.map((v) => (v > 0 ? v : 0));
}

function softmax(values: number[]): number[] {
  let maxValue = values[0];
  for (const v of values) {
    if (v > maxValue) maxValue = v;
  }
  const exps = values.map((v) => Math.exp(v - maxValue));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}

function predictProbabilities(features: number[], w: NetworkWeights): number[] {
  let x = linear(features, w['layer1.weight'], w['layer1.bias']);
  x = relu(x);
  x = linear(x, w['layer2.weight'], w['layer2.bias']);
  x = relu(x);
  x = linear(x, w['output.weight'], w['output.bias']);
  return softmax(x);
}

interface MediaPipeResult {
  landmarks: HandLandmark[][];
  handedness?: Array<Array<{ categoryName: string }>>;
  handednesses?: Array<Array<{ categoryName: string }>>;
}

function findControlHand(result: MediaPipeResult): HandLandmark[] | null {
  const handednessList = result.handedness ?? result.handednesses;
  if (!handednessList || !result.landmarks) return null;

  for (let index = 0; index < result.landmarks.length; index++) {
    let handLabel = handednessList[index]?.[0]?.categoryName;
    if (!handLabel) continue;
    if (SWAP_HANDEDNESS) {
      handLabel = handLabel === 'Left' ? 'Right' : 'Left';
    }
    if (handLabel === CONTROL_HAND) {
      return result.landmarks[index];
    }
  }
  return null;
}

export function classifyCameraError(err: unknown): CameraErrorInfo {
  const inIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  const name = err instanceof Error ? err.name : 'Error';
  const rawMsg = err instanceof Error ? err.message : String(err);
  const combined = `${name} ${rawMsg}`.toLowerCase();

  if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      code: 'NO_MEDIA_DEVICES',
      message: 'Trình duyệt hiện tại không hỗ trợ API webcam (hoặc trang chưa chạy qua HTTPS).',
      hint: 'Hãy mở bằng Chrome/Edge bản mới nhất qua đường dẫn HTTPS.',
      inIframe,
    };
  }

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError' ||
    combined.includes('permission') ||
    combined.includes('denied') ||
    combined.includes('not allowed')
  ) {
    return {
      code: name,
      message: inIframe
        ? 'Khung xem trước (iframe) đang chặn quyền truy cập webcam.'
        : 'Trình duyệt từ chối quyền truy cập webcam.',
      hint: inIframe
        ? 'Hãy bấm nút "Mở game ở tab riêng" bên dưới (hoặc tải lại trang) để trình duyệt cấp quyền webcam trực tiếp.'
        : 'Kiểm tra biểu tượng ổ khóa trên thanh địa chỉ → Cho phép Camera → tải lại trang.',
      inIframe,
    };
  }

  if (
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    name === 'AbortError' ||
    combined.includes('in use') ||
    combined.includes('could not start video')
  ) {
    return {
      code: name,
      message: 'Webcam đang bị ứng dụng khác chiếm dụng hoặc bị Windows/macOS chặn.',
      hint: 'Hãy tắt Zoom, Meet, OBS hoặc tab khác đang dùng camera, và kiểm tra Cài đặt Quyền riêng tư Camera của máy tính.',
      inIframe,
    };
  }

  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      code: name,
      message: 'Không tìm thấy thiết bị webcam nào kết nối với máy tính.',
      hint: 'Kiểm tra dây cắm webcam USB hoặc bật camera trong Device Manager / System Settings.',
      inIframe,
    };
  }

  return {
    code: name,
    message: `Không thể khởi động Camera AI (${name}: ${rawMsg}).`,
    hint: 'Kiểm tra kết nối mạng (để tải MediaPipe) hoặc thử chọn camera khác / mở ở tab mới.',
    inIframe,
  };
}

/**
 * Low-latency desktop & mobile webcam runner using the team's exact V2 6-class window.GESTURE_WEIGHTS
 * (model v3: 49 -> 128 -> 64 -> 6) and exact GestureBrain V2 filtering thresholds.
 */
export class RobustGestureBrain {
  private handLandmarker: {
    detectForVideo: (image: HTMLCanvasElement, timestampMs: number) => MediaPipeResult;
    close?: () => void;
  } | null = null;
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private running = false;
  private stage: CameraStage = 'idle';
  private rafId = 0;
  private lastVideoTime = -1;
  private lastDetectTimestamp = -1;
  private lastInferRunAt = 0;
  private lastInferDurationMs = 16;

  // Web Worker chạy MediaPipe ở luồng riêng (null = không dùng được, chạy trên luồng chính như cũ)
  private worker: Worker | null = null;
  private workerBusy = false;      // đang chờ worker trả kết quả khung trước
  private workerSentAt = 0;        // lúc gửi khung hình cho worker
  private workerFailed = false;    // worker từng bị lỗi -> từ giờ chạy trên luồng chính
  private activeDeviceId: string | undefined = undefined;

  private candidateAction: GestureActionCode | null = null;
  private candidateCount = 0;
  private stableAction: GestureActionCode = ACTION_RUN;

  private onUpdate: ((state: GestureBrainState) => void) | null = null;
  private onStageChange: ((stage: CameraStage) => void) | null = null;

  private inferCanvas: HTMLCanvasElement;
  private inferPen: CanvasRenderingContext2D | null;

  private state: GestureBrainState = {
    ready: false,
    handFound: false,
    className: '',
    classIndex: -1,
    confidence: 0,
    probabilities: [],
    action: ACTION_RUN,
    actionName: 'run',
    landmarks: null,
  };

  constructor() {
    this.inferCanvas = document.createElement('canvas');
    this.inferCanvas.width = INFER_WIDTH;
    this.inferCanvas.height = INFER_HEIGHT;
    this.inferPen = this.inferCanvas.getContext('2d', { willReadFrequently: false });
  }

  public getStage(): CameraStage {
    return this.stage;
  }

  public getState(): GestureBrainState {
    return this.state;
  }

  public getCameraCanvas(): HTMLCanvasElement {
    return this.inferCanvas;
  }

  /** Draws live mirrored 4:3 webcam video directly onto target preview canvas at full 60fps. */
  public drawLiveVideoMirrored(ctx: CanvasRenderingContext2D, targetW: number, targetH: number): boolean {
    const video = this.video;
    if (!video || video.readyState < 2) return false;
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (videoWidth <= 0 || videoHeight <= 0) return false;

    const targetRatio = targetW / targetH;
    let sourceWidth = videoWidth;
    let sourceHeight = videoHeight;
    if (videoWidth / videoHeight > targetRatio) {
      sourceWidth = videoHeight * targetRatio;
    } else {
      sourceHeight = videoWidth / targetRatio;
    }
    const sourceX = (videoWidth - sourceWidth) / 2;
    const sourceY = (videoHeight - sourceHeight) / 2;

    ctx.save();
    ctx.translate(targetW, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, targetW, targetH);
    ctx.restore();
    return true;
  }

  public getActiveDeviceId(): string | undefined {
    return this.activeDeviceId;
  }

  public async listCameras(): Promise<CameraDeviceInfo[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
    } catch {
      return [];
    }
  }

  private setStage(next: CameraStage): void {
    this.stage = next;
    this.onStageChange?.(next);
  }

  private async acquireStream(deviceId?: string): Promise<MediaStream> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Trình duyệt không hỗ trợ navigator.mediaDevices.getUserMedia');
    }

    const attempts: MediaStreamConstraints[] = deviceId
      ? [
          {
            video: {
              deviceId: { exact: deviceId },
              width: { ideal: CAMERA_WIDTH },
              height: { ideal: CAMERA_HEIGHT },
              frameRate: { ideal: 30, max: 60 },
            },
            audio: false,
          },
          { video: { deviceId: { ideal: deviceId } }, audio: false },
          { video: true, audio: false },
        ]
      : [
          {
            video: {
              width: { ideal: CAMERA_WIDTH },
              height: { ideal: CAMERA_HEIGHT },
              frameRate: { ideal: 30, max: 60 },
              facingMode: { ideal: 'user' },
            },
            audio: false,
          },
          { video: { width: { ideal: CAMERA_WIDTH }, height: { ideal: CAMERA_HEIGHT } }, audio: false },
          { video: true, audio: false },
        ];

    let lastError: unknown = null;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        lastError = err;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
          throw err;
        }
      }
    }
    throw lastError ?? new Error('Không thể mở luồng video từ webcam');
  }

  // Tạo worker và chờ nó nạp xong MediaPipe.
  // Trả về 'GPU' hoặc 'CPU' (worker đang chạy bằng gì), hoặc null nếu lỗi / quá 30 giây.
  private startWorker(): Promise<string | null> {
    return new Promise<string | null>((resolve) => {
      let worker: Worker;
      try {
        // Worker kiểu 'classic' (không phải 'module'): MediaPipe cần importScripts, chỉ có ở classic worker
        worker = new Worker(new URL('./handWorker.ts', import.meta.url), { type: 'classic' });
      } catch {
        resolve(null);
        return;
      }
      const timer = window.setTimeout(() => {
        worker.terminate();
        resolve(null);
      }, 30000);
      worker.onmessage = (event: MessageEvent) => {
        const message = event.data;
        if (message.type === 'ready') {
          window.clearTimeout(timer);
          worker.onmessage = (e: MessageEvent) => this.onWorkerMessage(e);
          worker.onerror = () => this.onWorkerCrash();   // lỗi giữa chừng -> chuyển về luồng chính
          this.worker = worker;
          resolve(message.delegate === 'GPU' ? 'GPU' : 'CPU');
        } else if (message.type === 'error') {
          window.clearTimeout(timer);
          worker.terminate();
          resolve(null);
        }
      };
      worker.onerror = () => {
        window.clearTimeout(timer);
        worker.terminate();
        resolve(null);
      };
      worker.postMessage({ type: 'init' });
    });
  }

  private onWorkerMessage(event: MessageEvent): void {
    const message = event.data;
    if (message.type !== 'result') return;
    this.workerBusy = false;
    if (!this.running) return;
    this.lastInferDurationMs = performance.now() - this.workerSentAt;
    this.handleResult({ landmarks: message.landmarks, handedness: message.handedness });
  }

  // Worker chết giữa chừng: bỏ worker, nạp MediaPipe trên luồng chính để game vẫn nhận cử chỉ
  private onWorkerCrash(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.workerBusy = false;
    this.workerFailed = true;
    this.ensureHandLandmarker().catch(() => {});
  }

  // Tạo MediaPipe trên luồng chính. gpuOnly = true: chỉ thử GPU, không được thì trả về null.
  private async createMainThreadLandmarker(gpuOnly: boolean): Promise<RobustGestureBrain['handLandmarker']> {
    const mediapipe = await import(/* @vite-ignore */ MEDIAPIPE_URL);
    const vision = await mediapipe.FilesetResolver.forVisionTasks(WASM_URL);

    const commonOpts = {
      runningMode: 'VIDEO' as const,
      numHands: 1,
      minHandDetectionConfidence: 0.45,
      minHandPresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    };

    try {
      return await mediapipe.HandLandmarker.createFromOptions(vision, {
        ...commonOpts,
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'GPU' },
      });
    } catch {
      if (gpuOnly) return null;
      return await mediapipe.HandLandmarker.createFromOptions(vision, {
        ...commonOpts,
        baseOptions: { modelAssetPath: HAND_MODEL_URL, delegate: 'CPU' },
      });
    }
  }

  private async ensureHandLandmarker(): Promise<void> {
    if (this.handLandmarker || this.worker) return;

    // Ưu tiên chạy MediaPipe trong worker để game không bị khựng
    const canUseWorker =
      !this.workerFailed && typeof Worker !== 'undefined' && typeof createImageBitmap !== 'undefined';
    if (canUseWorker) {
      const delegate = await this.startWorker();
      if (delegate === 'GPU') return;     // tốt nhất: worker + GPU
      if (delegate === 'CPU') {
        // Worker chỉ chạy được CPU (chậm ~6 lần). Thử GPU trên luồng chính:
        // được thì dùng luồng chính, không được thì giữ worker CPU (ít nhất game không bị khựng).
        const mainGpu = await this.createMainThreadLandmarker(true);
        const cpuWorker = this.worker as Worker | null;   // startWorker() vừa gán this.worker
        if (mainGpu && cpuWorker) {
          cpuWorker.terminate();
          this.worker = null;
          this.handLandmarker = mainGpu;
        }
        return;
      }
    }

    // Không dùng được worker -> chạy trên luồng chính như bản gốc (GPU, không được thì CPU)
    this.handLandmarker = await this.createMainThreadLandmarker(false);
  }

  public async start(options?: {
    deviceId?: string;
    onUpdate?: (state: GestureBrainState) => void;
    onStageChange?: (stage: CameraStage) => void;
  }): Promise<void> {
    this.stop();

    this.onUpdate = options?.onUpdate ?? null;
    this.onStageChange = options?.onStageChange ?? null;

    if (!window.GESTURE_WEIGHTS) {
      throw new Error('Chưa nạp file trọng số gesture_weights.js.');
    }

    this.setStage('requesting_camera');
    const stream = await this.acquireStream(options?.deviceId);
    this.stream = stream;

    const track = stream.getVideoTracks()[0];
    this.activeDeviceId = track?.getSettings?.().deviceId ?? options?.deviceId;

    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true');
    video.playsInline = true;
    video.muted = true;
    video.autoplay = true;
    video.srcObject = stream;
    this.video = video;

    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => resolve(), 3000);
      const onReady = () => {
        window.clearTimeout(timer);
        video.removeEventListener('loadeddata', onReady);
        video.removeEventListener('error', onErr);
        resolve();
      };
      const onErr = () => {
        window.clearTimeout(timer);
        video.removeEventListener('loadeddata', onReady);
        video.removeEventListener('error', onErr);
        reject(new Error('Luồng video webcam gặp lỗi khi phát'));
      };
      if (video.readyState >= 2) {
        window.clearTimeout(timer);
        resolve();
      } else {
        video.addEventListener('loadeddata', onReady);
        video.addEventListener('error', onErr);
      }
      video.play().catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
    });

    this.running = true;
    this.lastVideoTime = -1;
    this.lastInferRunAt = 0;
    this.candidateAction = null;
    this.candidateCount = 0;
    this.stableAction = ACTION_RUN;
    this.state.ready = false;

    this.setStage('loading_ai');
    this.rafId = window.requestAnimationFrame(this.loop);

    try {
      await this.ensureHandLandmarker();
    } catch (err) {
      this.stop();
      throw err;
    }

    if (!this.running) return;

    this.state.ready = true;
    this.setStage('ready');
    this.onUpdate?.(this.state);
  }

  public stop(): void {
    this.running = false;
    this.workerBusy = false;
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.state = {
      ready: false,
      handFound: false,
      className: '',
      classIndex: -1,
      confidence: 0,
      probabilities: [],
      action: ACTION_RUN,
      actionName: 'run',
      landmarks: null,
    };
    if (this.video) {
      this.video.pause();
      this.video.srcObject = null;
      this.video = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.setStage('idle');
  }

  private detect(now: number): void {
    const pen = this.inferPen;
    if (!pen || !window.GESTURE_WEIGHTS) return;
    if (!this.handLandmarker && !this.worker) return;
    if (this.worker && this.workerBusy) {
      // Khung trước chưa xong thì bỏ qua khung này.
      // Quá 1 giây chưa có kết quả (tin nhắn bị mất) thì thôi chờ, gửi khung mới.
      if (performance.now() - this.workerSentAt < 1000) return;
      this.workerBusy = false;
    }
    if (!this.drawLiveVideoMirrored(pen, INFER_WIDTH, INFER_HEIGHT)) return;

    const ts = Math.max(this.lastDetectTimestamp + 1, Math.floor(now));
    this.lastDetectTimestamp = ts;

    if (this.worker) {
      // Chụp khung hình 320x240 thành ảnh rồi chuyển hẳn cho worker (không sao chép)
      const worker = this.worker;
      this.workerBusy = true;
      this.workerSentAt = performance.now();
      this.lastInferRunAt = now;
      createImageBitmap(this.inferCanvas).then(
        (bitmap) => worker.postMessage({ type: 'detect', bitmap, ts }, [bitmap]),
        () => {
          this.workerBusy = false;
        },
      );
      return;
    }

    if (!this.handLandmarker) return;
    const t0 = performance.now();
    let result: MediaPipeResult;
    try {
      result = this.handLandmarker.detectForVideo(this.inferCanvas, ts);
    } catch {
      return;
    }
    this.lastInferDurationMs = performance.now() - t0;
    this.lastInferRunAt = now;
    this.handleResult(result);
  }

  // Từ kết quả MediaPipe: chọn tay điều khiển -> model v3 -> lọc nhiễu -> cập nhật hành động
  private handleResult(result: MediaPipeResult): void {
    const landmarks = findControlHand(result);
    let detectedAction: GestureActionCode = ACTION_RUN;
    let veryConfident = false;

    if (landmarks === null) {
      this.state.handFound = false;
      this.state.className = '';
      this.state.classIndex = -1;
      this.state.confidence = 0;
      this.state.probabilities = [];
      this.state.landmarks = null;
      veryConfident = true;
    } else {
      const weights = window.GESTURE_WEIGHTS as unknown as NetworkWeights;
      const probabilities = predictProbabilities(landmarksToFeatures(landmarks), weights);
      let bestIndex = 0;
      for (let i = 1; i < probabilities.length; i++) {
        if (probabilities[i] > probabilities[bestIndex]) {
          bestIndex = i;
        }
      }
      const confidence = probabilities[bestIndex];
      if (confidence >= CONFIDENCE_THRESHOLD) {
        detectedAction = CLASS_ACTIONS[bestIndex] ?? ACTION_RUN;
      }
      veryConfident = confidence >= INSTANT_CONFIDENCE;

      this.state.handFound = true;
      this.state.className = CLASS_NAMES[bestIndex] ?? '';
      this.state.classIndex = bestIndex;
      this.state.confidence = confidence;
      this.state.probabilities = probabilities;
      this.state.landmarks = landmarks;
    }

    if (detectedAction === this.candidateAction) {
      this.candidateCount += 1;
    } else {
      this.candidateAction = detectedAction;
      this.candidateCount = 1;
    }

    if (this.candidateCount >= STABLE_FRAMES && this.candidateAction !== null) {
      this.stableAction = this.candidateAction;
    } else if (veryConfident && INSTANT_ALLOWED[detectedAction]) {
      this.stableAction = detectedAction;
    }

    this.state.action = this.stableAction;
    this.state.actionName = ACTION_NAMES[this.stableAction];
    this.onUpdate?.(this.state);
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    if (this.video && this.video.readyState >= 2) {
      // Có worker: gửi ngay mỗi khung hình mới của camera (giống bản v1 cũ), cờ workerBusy đã chặn gửi dồn.
      // Không có worker (AI chạy trên luồng chính): giãn cách để game còn thời gian vẽ.
      const minGapMs = this.worker ? 0 : Math.max(28, Math.min(65, this.lastInferDurationMs * 1.35));
      if (this.video.currentTime !== this.lastVideoTime && now - this.lastInferRunAt >= minGapMs) {
        this.lastVideoTime = this.video.currentTime;
        this.detect(now);
      }
    }
    this.rafId = window.requestAnimationFrame(this.loop);
  };
}

export const gestureBrainEngine = new RobustGestureBrain();
