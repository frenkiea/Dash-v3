import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Check, Cpu, ExternalLink, Hand, X } from 'lucide-react';
import { drawLiveCameraWithSkeleton, getActionAccentColor } from '../game/handOverlay';
import { GESTURE_CLASS_NAMES } from '../game/gestureController';
import {
  gestureBrainEngine,
  type CameraDeviceInfo,
  type CameraErrorInfo,
  type CameraStage,
} from '../game/robustGestureBrain';
import type { GestureActionCode, GestureBrainState } from '../game/types';

interface AILabModalProps {
  cameraStage: CameraStage;
  aiError: CameraErrorInfo | null;
  cameras: CameraDeviceInfo[];
  selectedCameraId: string;
  gestureSnapshot: GestureBrainState | null;
  continuousJumpHold: boolean;
  onToggleCamera: () => void;
  onSelectCamera: (deviceId: string) => void;
  onToggleContinuousJump: (enabled: boolean) => void;
  onClose: () => void;
}

export function AILabModal({
  cameraStage,
  aiError,
  cameras,
  selectedCameraId,
  gestureSnapshot,
  continuousJumpHold,
  onToggleCamera,
  onSelectCamera,
  onToggleContinuousJump,
  onClose,
}: AILabModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [simulatedIndex, setSimulatedIndex] = useState<number | null>(null);

  const cameraActive = cameraStage === 'loading_ai' || cameraStage === 'ready';
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';

  useEffect(() => {
    if (!cameraActive) return;
    let rafId = 0;

    const tick = () => {
      const target = previewCanvasRef.current;
      if (target) {
        const st = gestureBrainEngine.getState();
        drawLiveCameraWithSkeleton(target, st.landmarks, st.action);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [cameraActive]);

  const effectiveClassIndex = aiReady
    ? gestureSnapshot?.handFound
      ? gestureSnapshot.classIndex
      : -1
    : simulatedIndex ?? -1;

  const effectiveAction: GestureActionCode = aiReady
    ? gestureSnapshot?.action ?? 0
    : simulatedIndex !== null && simulatedIndex >= 0 && simulatedIndex <= 5
      ? (simulatedIndex as GestureActionCode)
      : 0;

  const effectiveProbs = aiReady
    ? gestureSnapshot?.probabilities?.length === 6
      ? gestureSnapshot.probabilities
      : [0, 0, 0, 0, 0, 0]
    : simulatedIndex !== null
      ? [0, 1, 2, 3, 4, 5].map((i) => (i === simulatedIndex ? 0.96 : 0.008))
      : [0, 0, 0, 0, 0, 0];

  const ACTION_META: Record<GestureActionCode, { label: string; color: string; desc: string }> = {
    0: {
      label: 'CHẠY BÌNH THƯỜNG (run)',
      color: '#2ceaa3',
      desc: 'Tay thả lỏng hoặc nắm tay — chạy bình thường trên đường đua',
    },
    1: {
      label: 'NHẢY 1 LẦN (jump)',
      color: '#00f0ff',
      desc: '☝ 1 ngón — nhảy qua gai đơn, bệ khối & vòng năng lượng',
    },
    2: {
      label: 'NHẢY 2 LẦN (double_jump)',
      color: '#ffb800',
      desc: '✌ 2 ngón — nhảy đôi 2 nhịp cao vượt tháp gai lớn & hố rộng',
    },
    3: {
      label: 'LÉP XUỐNG (duck)',
      color: '#e85cff',
      desc: '✋ Xòe cả bàn tay — ép khối thấp 1/2 để chui dưới tia laser thấp, hoặc hạ nhanh trên không',
    },
    4: {
      label: 'TẠM DỪNG (pause)',
      color: '#ff4d6d',
      desc: '👎 Ngón cái chỉ xuống — giữ khoảng 1 giây trong lúc đang chơi để tạm dừng',
    },
    5: {
      label: 'BẮN KAMEHAMEHA / TIẾP TỤC',
      color: '#a3e635',
      desc: '👍 Ngón cái chỉ lên — khi đang chơi (đủ 3 đạn): bắn Kamehameha 20m; khi tạm dừng/thua: giữ 1s để tiếp tục',
    },
  };

  const actionMeta = ACTION_META[effectiveAction] ?? ACTION_META[0];

  const buttonText =
    cameraStage === 'requesting_camera'
      ? 'ĐANG MỞ WEBCAM...'
      : cameraStage === 'loading_ai'
        ? 'WEBCAM ĐÃ BẬT · ĐANG TẢI MEDIAPIPE...'
        : aiReady
          ? 'TẮT WEBCAM AI'
          : 'BẬT WEBCAM AI';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040814]/86 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Phòng kiểm tra bộ não AI cử chỉ tay"
    >
      <div className="chamfer-panel w-full max-w-3xl bg-[#0a1328] border-2 border-[#00f0ff]/55 shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0e1b38] border-b border-white/12">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-[#00f0ff]" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-white leading-tight">
                Phòng Kiểm Tra AI — GestureNet
              </h2>
              <p className="text-xs font-mono-num text-[#94a3b8]">
                MediaPipe 21 điểm tay phải → MLP v3 (49 → 128 → 64 → 6) · Ngưỡng 80%
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng phòng kiểm tra AI"
            className="chamfer-sm flex h-9 w-9 items-center justify-center bg-[#081022] border border-white/20 text-[#cbd5e1] hover:border-[#00f0ff] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: Live Mirrored Webcam + 21-Point Skeleton + Camera Device Selector */}
          <div className="flex flex-col gap-3">
            <div className="relative aspect-[4/3] w-full bg-[#050915] border-2 border-white/15 overflow-hidden flex items-center justify-center">
              {cameraActive ? (
                <canvas
                  ref={previewCanvasRef}
                  width={480}
                  height={360}
                  className="h-full w-full block"
                />
              ) : (
                <div className="text-center px-5">
                  <Hand className="h-10 w-10 text-[#00f0ff]/75 mx-auto mb-2.5" />
                  <p className="text-sm font-bold text-white">Webcam AI chưa bật</p>
                  <p className="mt-1 text-xs text-[#94a3b8] leading-relaxed">
                    Bấm nút bên dưới để mở webcam máy tính ngay lập tức và nhận diện bàn tay phải, hoặc bấm 6 nút mô phỏng bên phải.
                  </p>
                </div>
              )}

              {cameraActive && (
                <div
                  className="absolute top-2 left-2 px-2 py-0.5 text-[11px] font-mono-num font-bold bg-[#050915]/88 border"
                  style={{
                    borderColor:
                      cameraStage === 'loading_ai'
                        ? '#ffb800'
                        : getActionAccentColor(effectiveAction),
                    color:
                      cameraStage === 'loading_ai'
                        ? '#ffd23f'
                        : getActionAccentColor(effectiveAction),
                  }}
                >
                  {cameraStage === 'loading_ai'
                    ? 'ĐANG TẢI MODEL BÀN TAY...'
                    : gestureSnapshot?.handFound
                      ? 'ĐÃ THẤY TAY PHẢI'
                      : 'ĐƯA BÀN TAY PHẢI VÀO KHUNG'}
                </div>
              )}
            </div>

            {cameras.length > 1 && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="camera-device-select"
                  className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#94a3b8]"
                >
                  Chọn thiết bị Webcam ({cameras.length})
                </label>
                <select
                  id="camera-device-select"
                  value={selectedCameraId}
                  onChange={(e) => onSelectCamera(e.target.value)}
                  className="bg-[#081022] border border-white/20 text-xs text-white px-2.5 py-2 outline-none focus:border-[#00f0ff]"
                >
                  {cameras.map((cam) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleCamera}
              disabled={aiBusy}
              className={`chamfer-sm flex items-center justify-center gap-2 py-2.5 px-4 font-bold text-sm border-2 transition-colors cursor-pointer ${
                aiReady
                  ? 'bg-[#2a0c1d] border-[#ff4d6d] text-[#ff8da8] hover:bg-[#3d112a]'
                  : 'bg-[#00f0ff] border-[#00f0ff] text-[#050b18] hover:bg-[#5ef6ff]'
              } disabled:opacity-60`}
            >
              {aiReady ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
              {buttonText}
            </button>

            {aiError && (
              <div className="text-xs bg-[#2a0c1d] border border-[#ff2e63]/60 px-3 py-2 text-[#ffd6e0] space-y-1">
                <p className="font-bold text-[#ff8da8]">{aiError.message}</p>
                <p className="text-[#f1c4d0]/90">{aiError.hint}</p>
                {aiError.inIframe && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-1 font-bold text-[#00f0ff] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Mở game ở tab riêng để dùng webcam
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Right: 4-Class Softmax Readout + Gesture Mapping + Jump Feel Option */}
          <div className="flex flex-col justify-between gap-3.5">
            <div
              className="chamfer-sm p-3 bg-[#081022] border-2"
              style={{ borderColor: actionMeta.color }}
            >
              <div className="text-[11px] font-mono-num uppercase tracking-[0.14em] text-[#94a3b8]">
                HÀNH ĐỘNG ĐÃ LỌC NHIỄU
              </div>
              <div
                className="mt-0.5 font-display text-lg font-extrabold"
                style={{ color: actionMeta.color }}
              >
                {actionMeta.label}
              </div>
              <div className="mt-0.5 text-xs text-[#cbd5e1]">{actionMeta.desc}</div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-num text-[#94a3b8]">
                <span>XÁC SUẤT 6 LỚP CỬ CHỈ</span>
                {!aiReady && <span className="text-[#ffb800]">BẤM ĐỂ MÔ PHỎNG</span>}
              </div>

              {GESTURE_CLASS_NAMES.map((name, idx) => {
                const pct = Math.round((effectiveProbs[idx] ?? 0) * 100);
                const active = effectiveClassIndex === idx;
                const barColor = getActionAccentColor(idx as GestureActionCode);
                const mappingList = [
                  '→ Chạy',
                  '→ Nhảy 1 lần',
                  '→ Nhảy 2 lần',
                  '→ Lép xuống',
                  '→ Tạm dừng (1s)',
                  '→ Bắn Kame / tiếp tục',
                ];
                const mappingText = mappingList[idx] ?? '→ Chạy';
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      if (!aiReady) setSimulatedIndex(idx);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 border transition-colors ${
                      active
                        ? 'bg-[#12264a] border-[#00f0ff]'
                        : 'bg-[#081022] border-white/10 hover:border-white/30'
                    } ${!aiReady ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-num">
                      <span className="font-bold text-white">
                        {name} <span className="text-[#94a3b8] font-normal">{mappingText}</span>
                      </span>
                      <span className="font-bold" style={{ color: barColor }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full bg-[#132242] overflow-hidden">
                      <div
                        className="h-full transition-all duration-100"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onToggleContinuousJump(!continuousJumpHold)}
              className="flex items-start gap-2.5 p-2.5 bg-[#081022] border border-white/15 hover:border-[#00f0ff]/60 text-left cursor-pointer"
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border ${
                  continuousJumpHold
                    ? 'bg-[#00f0ff] border-[#00f0ff] text-[#050b18]'
                    : 'border-white/40 text-transparent'
                }`}
              >
                <Check className="h-3 w-3 stroke-[3]" />
              </span>
              <span className="text-xs leading-snug text-[#cbd5e1]">
                <strong className="text-white block">Giữ 1 ngón để nhảy liên tục</strong>
                Tắt (mặc định): nhảy 1 lần mỗi cử chỉ, tránh đụng tia laser trần.
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
