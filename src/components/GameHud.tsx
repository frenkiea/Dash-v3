import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Coins,
  Crosshair,
  Home,
  Lock,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { drawLiveCameraWithSkeleton, getActionAccentColor } from '../game/handOverlay';
import { GESTURE_CLASS_NAMES } from '../game/gestureController';
import { CUBE_SKINS } from '../game/levels';
import { gestureBrainEngine, type CameraStage } from '../game/robustGestureBrain';
import type { CubeSkin, GestureActionCode, GestureBrainState, LevelDefinition } from '../game/types';
import { CubeSkinPreview } from './CubeSkinPreview';

interface GameHudProps {
  level: LevelDefinition;
  attempts: number;
  coinsCollected: number;
  runTotalCoins: number;
  levelsCleared: number;
  walletCoins: number;
  ammo: number;
  energyOrbs: number;
  energyReady: boolean;
  invincibleActive: boolean;
  titanFormActive?: boolean;
  kamehamehaActive: boolean;
  hollowPurpleActive: boolean;
  equippedSkin: CubeSkin;
  muted: boolean;
  cameraStage: CameraStage;
  aiDockExpanded: boolean;
  gestureSnapshot: GestureBrainState | null;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
  progressTextRef: React.RefObject<HTMLSpanElement | null>;
  energyFillRef: React.RefObject<HTMLDivElement | null>;
  energyTextRef: React.RefObject<HTMLSpanElement | null>;
  pauseHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  pauseHoldBarRef: React.RefObject<HTMLDivElement | null>;
  isTraining?: boolean;
  obstaclesDestroyed?: number;
  unlockedSkinIds?: string[];
  onPause: () => void;
  onRestart: () => void;
  onExitTraining?: () => void;
  onSelectTrainingSkin?: (skinId: string) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleAIDock: () => void;
  onFireKamehameha: () => void;
  onFireHollowPurple: () => void;
  onActivateInvincible: () => void;
}

export function GameHud({
  level,
  attempts,
  coinsCollected,
  runTotalCoins,
  levelsCleared,
  walletCoins,
  ammo,
  energyOrbs,
  energyReady,
  invincibleActive,
  titanFormActive = false,
  kamehamehaActive,
  hollowPurpleActive,
  equippedSkin,
  muted,
  cameraStage,
  aiDockExpanded,
  gestureSnapshot,
  progressBarRef,
  progressTextRef,
  energyFillRef,
  energyTextRef,
  pauseHoldBoxRef,
  pauseHoldBarRef,
  isTraining = false,
  obstaclesDestroyed = 0,
  unlockedSkinIds = [],
  onPause,
  onRestart,
  onExitTraining,
  onSelectTrainingSkin,
  onToggleMute,
  onToggleCamera,
  onToggleAIDock,
  onFireKamehameha,
  onFireHollowPurple,
  onActivateInvincible,
}: GameHudProps) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [skinBarOpen, setSkinBarOpen] = useState<boolean>(true);
  const cameraActive = cameraStage === 'loading_ai' || cameraStage === 'ready';
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';

  // Redraw clean live mirrored webcam (without hand landmark joints) while camera is active
  useEffect(() => {
    if (!cameraActive || !aiDockExpanded) return;
    let rafId = 0;

    const renderMini = () => {
      const target = miniCanvasRef.current;
      if (target) {
        const st = gestureBrainEngine.getState();
        drawLiveCameraWithSkeleton(target, st.landmarks, st.action, false);
      }
      rafId = window.requestAnimationFrame(renderMini);
    };

    rafId = window.requestAnimationFrame(renderMini);
    return () => window.cancelAnimationFrame(rafId);
  }, [cameraActive, aiDockExpanded]);

  const activeAction = gestureSnapshot?.action ?? 0;
  const accentColor = getActionAccentColor(activeAction);
  const actionLabel =
    cameraStage === 'loading_ai'
      ? 'ĐANG TẢI AI...'
      : activeAction === 5
        ? 'TIẾP TỤC'
        : activeAction === 4
          ? 'TẠM DỪNG'
          : activeAction === 3
            ? 'LÉP XUỐNG'
            : activeAction === 2
              ? 'NHẢY 2 LẦN'
              : activeAction === 1
                ? 'NHẢY'
                : 'CHẠY';
  const detectedClass =
    cameraStage === 'loading_ai'
      ? 'Đang tải MediaPipe...'
      : gestureSnapshot?.handFound && gestureSnapshot.className
        ? gestureSnapshot.className
        : 'Không thấy tay phải';

  const kit = equippedSkin.skills;
  const isArminColossalNow = equippedSkin.variant === 'armin' && (invincibleActive || titanFormActive);
  const isErenFoundingNow = equippedSkin.variant === 'eren' && invincibleActive;
  const isErenAttackNow = equippedSkin.variant === 'eren' && !invincibleActive && titanFormActive;
  const beamLabel = isArminColossalNow
    ? 'GIẪM MARLEY'
    : isErenFoundingNow
      ? 'TITAN VÔ TRI'
      : isErenAttackNow
        ? 'BÚA CHIẾN'
        : kit?.beamShort ?? 'KAMEHAMEHA';
  const beamFullName = isArminColossalNow
    ? 'Giẫm Đạp Marley'
    : isErenFoundingNow
      ? 'Triệu Hồi Titan Vô Tri'
      : isErenAttackNow
        ? 'Búa Chiến · Gai Đá'
        : kit?.beamName ?? 'Kamehameha';
  const orbLabel = kit?.orbShort ?? 'HƯ THỨC: TỬ';
  const orbFullName = kit?.orbName ?? 'Hư Thức: Tử';
  const formLabel = kit?.formShort ?? 'BẤT TỬ';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Row: Left Level/Attempt · Center Progress Bar · Right Utility Buttons */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Cluster */}
        <div className="flex flex-col">
          {isTraining ? (
            <>
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#2ceaa3] hud-stroke">
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
                PHÒNG LUYỆN · BẤT TỬ HOÀN TOÀN
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-num text-lg sm:text-xl font-extrabold text-white hud-stroke truncate max-w-[180px] sm:max-w-[240px]">
                  {equippedSkin.name}
                </span>
                <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[#a7f3d0] hud-stroke tabular-nums whitespace-nowrap">
                  PHÁ {obstaclesDestroyed}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="font-mono-num text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#7dd3fc] hud-stroke">
                {level.name}
                {levelsCleared > 0 ? ` · +${levelsCleared} MÀN` : ''}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-white hud-stroke tabular-nums">
                  LẦN {attempts}
                </span>
                <span
                  data-testid="hud-coins"
                  aria-label={`Xu lượt này ${coinsCollected}${level.isEndless ? '' : `/${runTotalCoins}`}, tổng ví ${walletCoins} xu`}
                  className="flex items-center gap-1 font-mono-num text-sm sm:text-base font-extrabold text-[#facc15] hud-stroke tabular-nums"
                >
                  <Coins className="h-4 w-4 shrink-0 text-[#facc15]" />
                  {level.isEndless ? coinsCollected : `${coinsCollected}/${runTotalCoins}`}
                  <span className="hidden sm:inline text-[11px] font-bold text-[#fde68a]/85">
                    · TÚI {walletCoins}
                  </span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Top-Center Progress Meter (60Hz mutated via DOM refs, zero React re-render) */}
        <div className="flex-1 max-w-[300px] sm:max-w-[380px] pt-1">
          <div className="flex items-center justify-between mb-1 px-0.5">
            <span className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] hud-stroke">
              {level.isEndless ? 'KHOẢNG CÁCH' : 'TIẾN ĐỘ'}
            </span>
            <span
              ref={progressTextRef}
              data-testid="hud-progress"
              className="font-mono-num text-base sm:text-lg font-extrabold text-white hud-stroke"
            >
              {level.isEndless ? '0m' : '0%'}
            </span>
          </div>
          <div className="h-2.5 w-full bg-[#060b18]/90 border border-[#00f0ff]/45 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-[#00f0ff]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Top-Right Compact Utility Square Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            disabled={aiBusy}
            title={aiReady ? 'Tắt Camera AI' : 'Bật Camera AI'}
            aria-label={aiReady ? 'Tắt Camera AI' : 'Bật Camera AI'}
            className={`chamfer-sm flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border transition-colors cursor-pointer ${
              cameraActive
                ? 'bg-[#0b2e26]/95 border-[#2ceaa3] text-[#2ceaa3]'
                : 'bg-[#091227]/92 border-white/25 text-[#cbd5e1] hover:border-[#ffb800] hover:text-[#ffb800]'
            }`}
          >
            {cameraActive ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="chamfer-sm flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#091227]/92 border border-white/25 text-[#e2f2ff] hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            title="Chơi lại (R)"
            aria-label="Chơi lại"
            className="chamfer-sm flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#091227]/92 border border-white/25 text-[#e2f2ff] hover:border-[#ffb800] hover:text-[#ffb800] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {isTraining && onExitTraining && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="exit-training-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onExitTraining();
              }}
              title="Thoát phòng luyện về trang chủ"
              aria-label="Thoát phòng luyện"
              className="chamfer-sm flex h-9 sm:h-10 items-center gap-1.5 bg-[#0b2a24]/95 border border-[#2ceaa3]/65 hover:border-[#2ceaa3] hover:bg-[#114238] px-2.5 font-mono-num text-[11px] font-extrabold text-[#a7f3d0] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">THOÁT</span>
            </button>
          )}

          <button
            ref={pauseHoldBoxRef}
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            title="Tạm dừng (P / Esc / Giữ 👎 1s)"
            aria-label="Tạm dừng"
            className="chamfer-sm relative overflow-hidden flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#091227]/92 border border-white/25 text-[#e2f2ff] hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
          >
            <div
              ref={pauseHoldBarRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 origin-left bg-[#ff4d6d]"
              style={{ transform: 'scaleX(0)' }}
            />
            <Pause className="relative z-10 h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Right-Side Vertical Energy Bar (Thanh Năng Lượng bên góc phải — 10s Bất Tử) */}
      <div className="flex justify-end my-auto py-2">
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-energy-bar"
          disabled={!energyReady || invincibleActive}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (energyReady && !invincibleActive) {
              onActivateInvincible();
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
          }}
          title={
            invincibleActive
              ? 'Đang kích hoạt Bất Tử 10 giây!'
              : energyReady
                ? 'Nhấn để kích hoạt Bất Tử 10 giây (hoặc phím B)'
                : `Nhặt cục năng lượng (${energyOrbs}/5) để kích hoạt Bất Tử 10 giây`
          }
          aria-label={
            invincibleActive
              ? 'Đang bất tử'
              : energyReady
                ? 'Kích hoạt bất tử 10 giây (phím B)'
                : `Thanh năng lượng ${energyOrbs} trên 5`
          }
          className={`pointer-events-auto chamfer-sm w-[70px] sm:w-[78px] px-2 py-2.5 border flex flex-col items-center gap-1.5 font-mono-num transition-all select-none ${
            invincibleActive
              ? 'bg-[#2a2104]/95 border-[#facc15] shadow-[0_0_24px_rgba(250,204,21,0.78)] cursor-default'
              : energyReady
                ? 'bg-[#082e21]/95 border-[#facc15] hover:bg-[#0d3f2e] shadow-[0_0_22px_rgba(52,211,153,0.72)] cursor-pointer'
                : 'bg-[#081022]/88 border-[#34d399]/35 cursor-default'
          }`}
        >
          <Shield
            className={`h-4 w-4 shrink-0 ${
              invincibleActive
                ? 'text-[#fde047] fill-[#facc15]/40'
                : energyReady
                  ? 'text-[#facc15] fill-[#34d399]/40'
                  : 'text-[#34d399]'
            }`}
          />
          <span
            className={`text-[8.5px] sm:text-[9px] font-extrabold tracking-[0.08em] leading-none text-center ${
              invincibleActive || energyReady ? 'text-[#fef08a]' : 'text-[#6ee7b7]'
            }`}
          >
            {invincibleActive ? formLabel : 'NĂNG LƯỢNG'}
          </span>

          {/* Vertical 5-orb segmented gauge (60Hz mutated via energyFillRef) */}
          <div className="relative h-24 sm:h-32 w-5 bg-[#040a16] border border-white/20 overflow-hidden">
            <div
              ref={energyFillRef}
              className={`absolute inset-0 origin-bottom ${
                invincibleActive
                  ? 'bg-gradient-to-t from-[#f59e0b] via-[#facc15] to-[#fef9c3]'
                  : energyReady
                    ? 'bg-gradient-to-t from-[#059669] via-[#34d399] to-[#fef08a]'
                    : 'bg-gradient-to-t from-[#059669] to-[#34d399]'
              }`}
              style={{ transform: 'scaleY(0)' }}
            />
            {/* 4 crisp internal divider lines for 5 energy orbs */}
            {[20, 40, 60, 80].map((pct) => (
              <div
                key={pct}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-[1px] bg-[#040a16]/85"
                style={{ bottom: `${pct}%` }}
              />
            ))}
          </div>

          <span
            ref={energyTextRef}
            data-testid="hud-energy-text"
            className={`text-[11px] sm:text-xs font-extrabold leading-none tabular-nums ${
              invincibleActive
                ? 'text-[#fef08a]'
                : energyReady
                  ? 'text-[#facc15]'
                  : 'text-white'
            }`}
          >
            0%
          </span>

          <span
            className={`text-[8.5px] font-extrabold leading-none tracking-tight whitespace-nowrap ${
              invincibleActive
                ? 'text-[#fde68a]'
                : energyReady
                  ? 'text-[#a7f3d0]'
                  : 'text-[#94a3b8]'
            }`}
          >
            {invincibleActive ? '10S KHIÊN' : energyReady ? 'BẤM [B]' : `${energyOrbs}/5 CỤC`}
          </span>
        </button>
      </div>

      {/* Bottom Row: Left Ki Ammo + Kamehameha Button · Right Optional Compact AI Vision Corner Dock */}
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-1.5">
          {/* Unlimited Ki Ammo Counter (no 6-bullet cap) + [F] Beam & [Q] Ultimate */}
          <div className="pointer-events-auto flex flex-wrap items-stretch gap-1.5">
            <div
              data-testid="hud-ammo"
              aria-label={`Đạn Ki ${ammo} (không giới hạn)`}
              className={`chamfer-sm bg-[#081022]/92 border px-2.5 py-1.5 flex flex-col justify-center gap-1 transition-colors ${
                hollowPurpleActive
                  ? 'border-[#e879f9] shadow-[0_0_20px_rgba(168,85,247,0.7)]'
                  : ammo >= 5
                    ? 'border-[#c084fc] shadow-[0_0_16px_rgba(168,85,247,0.48)]'
                    : ammo >= 3
                      ? 'border-[#00f0ff] shadow-[0_0_12px_rgba(0,229,255,0.28)]'
                      : 'border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-3 font-mono-num text-[10px] font-extrabold tracking-[0.12em]">
                <span
                  className={
                    ammo >= 5 || hollowPurpleActive
                      ? 'text-[#d8b4fe]'
                      : ammo >= 3
                        ? 'text-[#00f0ff]'
                        : 'text-[#94a3b8]'
                  }
                >
                  ĐẠN KI
                </span>
                <span className="text-white tabular-nums flex items-center gap-1">
                  {isTraining ? (
                    <span className="text-[#2ceaa3] font-black text-xs leading-none">∞ VÔ HẠN</span>
                  ) : (
                    <>
                      {ammo}
                      {ammo > 6 ? (
                        <span className="text-[9px] text-[#fde047]">+{ammo - 6}</span>
                      ) : (
                        <span className="text-[9px] text-[#64748b]">/∞</span>
                      )}
                    </>
                  )}
                </span>
              </div>

              {/* Two visual 3-slot charge banks: [■ ■ ■] | [■ ■ ■] (5+ highlights violet for Hư Thức: Tử) */}
              <div className="flex items-center gap-1.5">
                {[0, 1].map((bank) => {
                  const bankReady = ammo >= (bank + 1) * 3;
                  const purpleReady = ammo >= 5;
                  return (
                    <div
                      key={bank}
                      className={`flex items-center gap-1 px-1 py-0.5 border ${
                        purpleReady && bank === 1
                          ? 'border-[#c084fc]/85 bg-[#2e1065]/90'
                          : bankReady
                            ? 'border-[#00f0ff]/80 bg-[#0b2a4a]/90'
                            : 'border-white/10 bg-[#050b18]/80'
                      }`}
                    >
                      {[0, 1, 2].map((slot) => {
                        const idx = bank * 3 + slot;
                        const filled = idx < ammo;
                        const isPurpleTier = purpleReady && idx < 5;
                        return (
                          <span
                            key={slot}
                            className={`h-2.5 w-3.5 sm:w-4 transition-all duration-150 ${
                              filled
                                ? isPurpleTier
                                  ? 'bg-[#e9d5ff] shadow-[0_0_8px_#a855f7]'
                                  : bankReady
                                    ? 'bg-[#e0f2fe] shadow-[0_0_8px_#00f0ff]'
                                    : 'bg-[#00d8ff]'
                                : idx === 4
                                  ? 'bg-[#231942] border border-[#a855f7]/35'
                                  : 'bg-[#172542]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="fire-kamehameha"
              disabled={ammo < 3 || kamehamehaActive || hollowPurpleActive}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                if (ammo >= 3 && !kamehamehaActive && !hollowPurpleActive) {
                  onFireKamehameha();
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
              }}
              title={`Bắn ${beamFullName} (tốn 3 đạn · phá chướng ngại 20m) — Phím F / K / → hoặc 👍`}
              aria-label={`Bắn ${beamFullName}`}
              className={`chamfer-sm flex items-center gap-1.5 px-3 py-1.5 border font-mono-num text-xs font-extrabold tracking-wide transition-all ${
                kamehamehaActive
                  ? 'bg-[#e0f2fe] border-white text-[#041024] shadow-[0_0_24px_rgba(0,240,255,0.9)]'
                  : ammo >= 3 && !hollowPurpleActive
                    ? 'bg-[#00d8ff] hover:bg-[#5ef6ff] active:translate-y-[1px] border-[#e0f2fe] text-[#041024] shadow-[0_0_18px_rgba(0,229,255,0.65)] cursor-pointer'
                    : 'bg-[#091227]/85 border-white/15 text-[#64748b] cursor-not-allowed'
              }`}
            >
              <Zap
                className={`h-4 w-4 shrink-0 ${
                  (ammo >= 3 && !hollowPurpleActive) || kamehamehaActive ? 'fill-current' : ''
                }`}
              />
              <div className="flex flex-col items-start leading-none">
                <span className="text-[11px] sm:text-xs font-extrabold whitespace-nowrap">
                  {kamehamehaActive
                    ? 'ĐANG BẮN!'
                    : isTraining
                      ? `${beamLabel} · ∞`
                      : ammo >= 3
                        ? `${beamLabel} ×${Math.floor(ammo / 3)}`
                        : beamLabel}
                </span>
                <span
                  className={`mt-0.5 text-[9.5px] font-bold whitespace-nowrap ${
                    (ammo >= 3 && !hollowPurpleActive) || kamehamehaActive
                      ? 'text-[#082f49]'
                      : 'text-[#64748b]'
                  }`}
                >
                  {kamehamehaActive
                    ? isArminColossalNow
                      ? 'NỔ QUANH CHÂN!'
                      : '20M PHÁ HỦY'
                    : ammo >= 3
                      ? aiReady
                        ? 'PHÍM F / 👍'
                        : isArminColossalNow
                          ? 'PHÍM F · NỔ CHÂN'
                          : 'PHÍM F · 20M'
                      : `CẦN ${3 - ammo} ĐẠN`}
                </span>
              </div>
            </button>

            {/* Button/Q Ultimate Giant Orb (Hư Thức: Tử / anime signature ultimate — 5 bullets, 60m) */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="fire-hollow-purple"
              disabled={ammo < 5 || kamehamehaActive || hollowPurpleActive}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                if (ammo >= 5 && !kamehamehaActive && !hollowPurpleActive) {
                  onFireHollowPurple();
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
              }}
              title={`${orbFullName} (bấm nút hoặc phím Q · không dùng cử chỉ · tốn 5 đạn · 60m)`}
              aria-label={`Bắn ${orbFullName} (phím Q)`}
              className={`chamfer-sm relative overflow-hidden flex items-center gap-1.5 px-3 py-1.5 border font-mono-num text-xs font-extrabold tracking-wide transition-all ${
                hollowPurpleActive
                  ? 'bg-[#f5d0fe] border-white text-[#2e1065] shadow-[0_0_28px_rgba(192,132,252,0.95)]'
                  : ammo >= 5 && !kamehamehaActive
                    ? 'bg-[#7c3aed] hover:bg-[#9333ea] active:translate-y-[1px] border-[#e9d5ff] text-white shadow-[0_0_22px_rgba(168,85,247,0.75)] cursor-pointer'
                    : 'bg-[#120b24]/85 border-[#a855f7]/25 text-[#7c6f97] cursor-not-allowed'
              }`}
            >
              <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
                <Sparkles
                  className={`h-4 w-4 ${
                    hollowPurpleActive
                      ? 'text-[#581c87]'
                      : ammo >= 5 && !kamehamehaActive
                        ? 'text-[#f5d0fe]'
                        : 'text-[#7c6f97]'
                  }`}
                />
              </span>
              <div className="flex flex-col items-start leading-none">
                <span className="text-[11px] sm:text-xs font-extrabold whitespace-nowrap tabular-nums">
                  {hollowPurpleActive
                    ? `${orbLabel}!`
                    : isTraining
                      ? `${orbLabel} · ∞`
                      : ammo >= 5
                        ? `${orbLabel} ×${Math.floor(ammo / 5)}`
                        : orbLabel}
                </span>
                <span
                  className={`mt-0.5 text-[9.5px] font-bold whitespace-nowrap ${
                    hollowPurpleActive
                      ? 'text-[#4c1d95]'
                      : ammo >= 5 && !kamehamehaActive
                        ? 'text-[#f3e8ff]'
                        : 'text-[#7c6f97]'
                  }`}
                >
                  {hollowPurpleActive
                    ? '60M · 3× XÓA SỔ'
                    : ammo >= 5
                      ? 'PHÍM Q · 60M'
                      : `PHÍM Q · CẦN ${5 - ammo}`}
                </span>
              </div>
            </button>

            {isTraining && onSelectTrainingSkin && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-training-skins"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setSkinBarOpen((v) => !v);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                }}
                title="Mở/ẩn thanh đổi nhanh 15 nhân vật để test skill"
                className={`chamfer-sm flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-num text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  skinBarOpen
                    ? 'bg-[#0b2e26]/95 border-[#2ceaa3] text-[#2ceaa3]'
                    : 'bg-[#081022]/92 border-[#2ceaa3]/45 text-[#a7f3d0] hover:border-[#2ceaa3]'
                }`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>ĐỔI SKIN</span>
                {skinBarOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          {/* Live instant 15-skin trial bar inside Phòng Luyện Tập */}
          {isTraining && onSelectTrainingSkin && skinBarOpen && (
            <div
              data-testid="training-skin-bar"
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto max-w-[calc(100vw-24px)] sm:max-w-[760px] chamfer-sm bg-[#060d1f]/92 border border-[#2ceaa3]/40 px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto"
            >
              {CUBE_SKINS.map((sk) => {
                const active = sk.id === equippedSkin.id;
                const owned = unlockedSkinIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onSelectTrainingSkin(sk.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                    }}
                    title={
                      sk.skills
                        ? `${sk.name} — [F] ${sk.skills.beamName} · [Q] ${sk.skills.orbName}${owned ? '' : ' (Dùng thử miễn phí)'}`
                        : `${sk.name} — [F] Kamehameha · [Q] Hư Thức: Tử`
                    }
                    className={`relative chamfer-sm flex items-center gap-1.5 px-2 py-1 border text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#12332c] border-[#2ceaa3] text-white shadow-[0_0_10px_rgba(44,234,163,0.45)]'
                        : 'bg-[#0a142a]/90 border-white/12 text-[#94a3b8] hover:border-[#2ceaa3]/50 hover:text-white'
                    }`}
                  >
                    <CubeSkinPreview skin={sk} size={20} pose="idle" />
                    <span>{sk.name}</span>
                    {!owned && <Lock className="h-2.5 w-2.5 text-[#facc15]/80 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="hidden sm:block text-[11px] font-mono-num text-[#cbd5e1]/75 hud-stroke">
            {isTraining
              ? `PHÒNG LUYỆN BẤT TỬ · F/K: ${beamFullName} (∞) · Q: ${orbFullName} (∞) · B: ${formLabel} 10s (∞) · Space: Nhảy · ↓: Lép · P: Dừng`
              : aiReady
                ? `AI TAY PHẢI · ☝ Nhảy · ✌ Nhảy đôi · ✋ Lép · 👍 ${beamFullName} · Q: ${orbFullName} · B: Bất tử 10s · 👎 1s Dừng`
                : `Space/↑: Nhảy · W/Shift: Nhảy đôi · ↓/S: Lép · F/K: ${beamFullName} · Q: ${orbFullName} · B: Bất tử 10s · P: Dừng`}
          </div>
        </div>

        {cameraActive && (
          <div className="pointer-events-auto ml-auto chamfer-panel bg-[#081022]/94 border-2 border-[#00f0ff]/45 w-[224px] sm:w-[252px] overflow-hidden shadow-[0_10px_28px_rgba(3,6,18,0.75)]">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAIDock();
              }}
              className="w-full flex items-center justify-between px-2.5 py-1.5 bg-[#0e1b38] border-b border-white/12 text-left cursor-pointer"
            >
              <span className="font-mono-num text-[11px] font-extrabold" style={{ color: accentColor }}>
                {actionLabel}
              </span>
              <span className="flex items-center gap-1 font-mono-num text-[10px] text-[#cbd5e1]">
                {gestureSnapshot?.handFound
                  ? `${Math.round((gestureSnapshot.confidence || 0) * 100)}%`
                  : '---'}
                {aiDockExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              </span>
            </button>

            {aiDockExpanded && (
              <div className="p-2">
                <div className="relative aspect-[4/3] w-full bg-[#050814] border border-white/15 overflow-hidden">
                  <canvas
                    ref={miniCanvasRef}
                    width={320}
                    height={240}
                    className="h-full w-full block"
                  />
                  <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between bg-[#060b18]/85 px-1.5 py-0.5 text-[10px] font-mono-num">
                    <span className="truncate text-[#e2f2ff]">{detectedClass}</span>
                    <span style={{ color: accentColor }} className="font-bold">
                      {actionLabel}
                    </span>
                  </div>
                </div>

                {/* Compact 6-class softmax probabilities */}
                <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1">
                  {GESTURE_CLASS_NAMES.map((name, i) => {
                    const prob = gestureSnapshot?.probabilities?.[i] ?? 0;
                    const pct = Math.round(prob * 100);
                    const isBest = gestureSnapshot?.handFound && gestureSnapshot.classIndex === i;
                    const barColor = getActionAccentColor(i as GestureActionCode);
                    return (
                      <div key={name} className="text-[9.5px] font-mono-num">
                        <div className="flex justify-between gap-1 text-[#94a3b8]">
                          <span className={`truncate ${isBest ? 'text-white font-bold' : ''}`}>{name}</span>
                          <span className={isBest ? 'font-bold' : ''} style={isBest ? { color: barColor } : undefined}>
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1 bg-[#132242] mt-0.5">
                          <div
                            className="h-full transition-all duration-75"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
