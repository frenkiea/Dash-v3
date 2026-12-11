import {
  ArrowRight,
  Backpack,
  Coins,
  Home,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import type { GamePhase, LevelDefinition, RunSummary } from '../game/types';

interface StatusModalsProps {
  phase: GamePhase;
  level: LevelDefinition;
  summary: RunSummary | null;
  walletCoins: number;
  cameraActive?: boolean;
  resumeHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  resumeHoldBarRef: React.RefObject<HTMLDivElement | null>;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onGoTitle: () => void;
  onOpenAILab: () => void;
  onOpenInventory: () => void;
}

export function StatusModals({
  phase,
  level,
  summary,
  walletCoins,
  cameraActive = false,
  resumeHoldBoxRef,
  resumeHoldBarRef,
  onResume,
  onRestart,
  onNextLevel,
  onGoTitle,
  onOpenAILab,
  onOpenInventory,
}: StatusModalsProps) {
  if (phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#040814]/78 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Trò chơi đang tạm dừng"
      >
        <div className="chamfer-panel w-full max-w-md bg-[#0a1328] border-2 border-[#00f0ff]/60 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <div className="font-mono-num text-xs font-bold uppercase tracking-[0.18em] text-[#7dd3fc]">
            TẠM DỪNG · {level.name}
          </div>
          <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
            Nghỉ Nhịp Một Chút
          </h2>
          <p className="mt-1.5 text-sm text-[#94a3b8]">
            {cameraActive
              ? 'Giữ 👍 Ngón cái chỉ lên khoảng 1 giây để tiếp tục rảnh tay, hoặc bấm nút bên dưới.'
              : 'Giữ bàn tay phải gọn trong khung hình để AI nhận diện chính xác nhất.'}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              ref={resumeHoldBoxRef}
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResume();
              }}
              className="chamfer-sm relative overflow-hidden flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#050b18] font-display font-extrabold text-base py-3 px-4 transition-colors cursor-pointer"
            >
              <div
                ref={resumeHoldBarRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-left bg-[#a3e635]"
                style={{ transform: 'scaleX(0)' }}
              />
              <span className="relative z-10 flex items-center justify-center gap-2">
                <Play className="h-4 w-4 fill-current" />
                TIẾP TỤC CHƠI
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="chamfer-sm flex items-center justify-center gap-2 bg-[#11203d] border border-white/20 hover:border-[#ffb800] text-white hover:text-[#ffb800] font-bold text-sm py-2.5 px-3 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                CHƠI LẠI
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenAILab();
                }}
                className="chamfer-sm flex items-center justify-center gap-2 bg-[#11203d] border border-white/20 hover:border-[#00f0ff] text-white hover:text-[#00f0ff] font-bold text-sm py-2.5 px-3 cursor-pointer"
              >
                <Sliders className="h-4 w-4" />
                KIỂM TRA AI
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenInventory();
                }}
                className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#0f1d38] border border-[#facc15]/50 hover:border-[#facc15] text-[#fde047] font-bold text-sm py-2.5 px-3 cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Backpack className="h-4 w-4 shrink-0" />
                TÚI ĐỒ ({walletCoins})
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGoTitle();
                }}
                className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#081022] border border-white/15 hover:border-white/40 text-[#cbd5e1] hover:text-white font-semibold text-sm py-2.5 px-3 cursor-pointer whitespace-nowrap"
              >
                <Home className="h-4 w-4 shrink-0" />
                TRANG CHỦ
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if ((phase === 'gameover' || phase === 'victory') && summary) {
    const isVictory = phase === 'victory';
    const hasNextLevel = !level.isEndless && level.index < LEVELS.length - 2;

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#040814]/82 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={isVictory ? 'Hoàn thành màn chơi' : 'Kết thúc lượt chơi'}
      >
        <div
          className={`chamfer-panel w-full max-w-md bg-[#0a1328] border-2 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.88)] ${
            isVictory ? 'border-[#facc15]' : 'border-[#ff2e63]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-mono-num text-xs font-bold uppercase tracking-[0.18em] ${
                isVictory ? 'text-[#facc15]' : 'text-[#ff8da8]'
              }`}
            >
              {isVictory ? 'HOÀN THÀNH MÀN CHƠI' : `KẾT THÚC · LẦN ${summary.attempts}`}
            </span>
            {isVictory && <Trophy className="h-5 w-5 text-[#facc15]" />}
          </div>

          <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
            {isVictory ? `${summary.levelName} — 100%` : 'Chạm Chướng Ngại Vật'}
          </h2>

          {!isVictory && summary.deathReason && (
            <p className="mt-2 text-sm font-medium text-[#ffd23f] bg-[#241326] border border-[#ffb800]/35 px-3 py-2">
              {summary.deathReason}
            </p>
          )}

          {/* 3 Tabular Stat Tiles */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="chamfer-sm bg-[#081022] border border-white/12 p-3">
              <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
                {summary.isEndless ? 'KHOẢNG CÁCH' : 'TIẾN ĐỘ'}
              </div>
              <div className="mt-1 font-mono-num text-2xl font-extrabold text-white">
                {summary.isEndless ? `${summary.distanceMeters}m` : `${Math.round(summary.progress)}%`}
              </div>
            </div>

            <div className="chamfer-sm bg-[#081022] border border-white/12 p-3">
              <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
                KỶ LỤC
              </div>
              <div className="mt-1 font-mono-num text-2xl font-extrabold text-[#00f0ff]">
                {summary.isEndless
                  ? `${Math.round(summary.bestDistanceMeters)}m`
                  : `${Math.round(summary.bestProgress)}%`}
              </div>
            </div>

            <div className="chamfer-sm bg-[#081022] border border-white/12 p-3">
              <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
                XU NHẶT ĐƯỢC
              </div>
              <div className="mt-1 flex items-center gap-1 font-mono-num text-xl sm:text-2xl font-extrabold text-[#facc15] tabular-nums">
                <Coins className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#facc15]" />
                +{summary.coinsCollected}
              </div>
              <div className="mt-0.5 font-mono-num text-[10px] text-[#fde68a]/80 tabular-nums">
                Túi: {walletCoins} xu
              </div>
            </div>
          </div>

          {(summary.kamehamehaFired > 0 ||
            summary.hollowPurpleFired > 0 ||
            summary.invincibleUsed > 0) && (
            <div
              className={`mt-2 chamfer-sm flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs font-mono-num border ${
                summary.hollowPurpleFired > 0
                  ? 'bg-[#190e32] border-[#c084fc]/45'
                  : summary.invincibleUsed > 0 && summary.kamehamehaFired === 0
                    ? 'bg-[#1f1a06] border-[#facc15]/45'
                    : 'bg-[#071a2f] border-[#00f0ff]/35'
              }`}
            >
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                {summary.kamehamehaFired > 0 && (
                  <span className="flex items-center gap-1 font-bold text-[#38bdf8]">
                    <Zap className="h-3.5 w-3.5 fill-current" />
                    CHIÊU [F]: {summary.kamehamehaFired}
                  </span>
                )}
                {summary.hollowPurpleFired > 0 && (
                  <span className="flex items-center gap-1 font-bold text-[#d8b4fe]">
                    <Sparkles className="h-3.5 w-3.5" />
                    ĐẠI CHIÊU [Q]: {summary.hollowPurpleFired}
                  </span>
                )}
                {summary.invincibleUsed > 0 && (
                  <span className="flex items-center gap-1 font-bold text-[#fde047]">
                    <Shield className="h-3.5 w-3.5" />
                    BẤT TỬ: {summary.invincibleUsed}
                  </span>
                )}
              </div>
              <span className="font-bold text-[#e0f2fe] tabular-nums">
                PHÁ HỦY: {summary.obstaclesDestroyed}
              </span>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5">
            {isVictory && hasNextLevel ? (
              <button
                ref={resumeHoldBoxRef}
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onNextLevel();
                }}
                className="chamfer-sm relative overflow-hidden flex items-center justify-center gap-2 bg-[#facc15] hover:bg-[#fde047] text-[#050b18] font-display font-extrabold text-base py-3 px-4 transition-colors cursor-pointer"
              >
                <div
                  ref={resumeHoldBarRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 origin-left bg-[#a3e635]"
                  style={{ transform: 'scaleX(0)' }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2">
                  MÀN TIẾP THEO
                  <ArrowRight className="h-5 w-5" />
                </span>
              </button>
            ) : (
              <button
                ref={resumeHoldBoxRef}
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRestart();
                }}
                className="chamfer-sm relative overflow-hidden flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#050b18] font-display font-extrabold text-base py-3 px-4 transition-colors cursor-pointer"
              >
                <div
                  ref={resumeHoldBarRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 origin-left bg-[#a3e635]"
                  style={{ transform: 'scaleX(0)' }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <RotateCcw className="h-5 w-5" />
                  {isVictory ? 'CHƠI LẠI MÀN NÀY' : 'THỬ LẠI NGAY (R)'}
                </span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              {isVictory && hasNextLevel ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#11203d] border border-white/20 hover:border-[#00f0ff] text-white font-bold text-sm py-2.5 px-3 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  CHƠI LẠI
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenInventory();
                  }}
                  className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#0f1d38] border border-[#facc15]/50 hover:border-[#facc15] text-[#fde047] font-bold text-sm py-2.5 px-3 cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Backpack className="h-4 w-4 shrink-0" />
                  TÚI ĐỒ ({walletCoins})
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGoTitle();
                }}
                className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#081022] border border-white/15 hover:border-white/40 text-[#cbd5e1] hover:text-white font-semibold text-sm py-2.5 px-3 cursor-pointer whitespace-nowrap"
              >
                <Home className="h-4 w-4 shrink-0" />
                TRANG CHỦ
              </button>
            </div>

            {isVictory && hasNextLevel && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenInventory();
                }}
                className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#0f1d38] border border-[#facc15]/50 hover:border-[#facc15] text-[#fde047] font-bold text-sm py-2 px-3 cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Backpack className="h-4 w-4 shrink-0" />
                MỞ TÚI ĐỒ ({walletCoins} xu)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
