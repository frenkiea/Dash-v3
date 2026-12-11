import {
  Backpack,
  Camera,
  Coins,
  Crosshair,
  ExternalLink,
  Hand,
  Play,
  Sliders,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CUBE_SKINS, LEVELS } from '../game/levels';
import type { CameraErrorInfo, CameraStage } from '../game/robustGestureBrain';
import { CubeSkinPreview } from './CubeSkinPreview';

interface TitleOverlayProps {
  selectedLevelIndex: number;
  onSelectLevel: (idx: number) => void;
  selectedSkinId: string;
  unlockedSkinIds: string[];
  walletCoins: number;
  onSelectSkin: (id: string) => void;
  onOpenInventory: () => void;
  bestRecords: Record<string, number>;
  cameraStage: CameraStage;
  aiError: CameraErrorInfo | null;
  muted: boolean;
  resumeHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  resumeHoldBarRef: React.RefObject<HTMLDivElement | null>;
  onStartGame: () => void;
  onStartTraining: () => void;
  onToggleCamera: () => void;
  onOpenAILab: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  selectedLevelIndex,
  onSelectLevel,
  selectedSkinId,
  unlockedSkinIds,
  walletCoins,
  onSelectSkin,
  onOpenInventory,
  bestRecords,
  cameraStage,
  aiError,
  muted,
  resumeHoldBoxRef,
  resumeHoldBarRef,
  onStartGame,
  onStartTraining,
  onToggleCamera,
  onOpenAILab,
  onToggleMute,
}: TitleOverlayProps) {
  const currentLevel = LEVELS[selectedLevelIndex] ?? LEVELS[0];
  const equippedSkin = CUBE_SKINS.find((s) => s.id === selectedSkinId) ?? CUBE_SKINS[0];
  const ownedSkins = CUBE_SKINS.filter((s) => unlockedSkinIds.includes(s.id));
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';
  const cameraBtnLabel =
    cameraStage === 'requesting_camera'
      ? 'ĐANG MỞ WEBCAM...'
      : cameraStage === 'loading_ai'
        ? 'ĐANG TẢI AI...'
        : aiReady
          ? 'TẮT CAMERA AI'
          : 'BẬT CAMERA AI';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7 pointer-events-none">
      {/* Top Row: Bespoke Prismatic Aura Title Lockup (Left) & Wallet + Audio Toggle (Right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-xl">
          <svg
            viewBox="0 0 470 92"
            className="w-[270px] sm:w-[390px] h-auto drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label="Prismatic Aura — Tốc Độ Ánh Sáng - AI Cử Chỉ"
          >
            <defs>
              <linearGradient id="paAuraTextGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="46%" stopColor="#7dd3fc" />
                <stop offset="72%" stopColor="#fde68a" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <linearGradient id="paBadgeBg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#081228" />
                <stop offset="100%" stopColor="#040918" />
              </linearGradient>
              <linearGradient id="paBadgeBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
                <stop offset="50%" stopColor="#1e40af" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.55" />
              </linearGradient>
              <linearGradient id="paPrismTop" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
                <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="paPrismSide" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#0369a1" stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id="paGoldCube" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <radialGradient id="paIconGlow" cx="56%" cy="44%" r="52%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
                <stop offset="65%" stopColor="#0284c7" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
              </radialGradient>
              <filter id="paSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Rounded-square dark navy emblem tile */}
            <rect
              x="4"
              y="6"
              width="78"
              height="78"
              rx="18"
              fill="url(#paBadgeBg)"
              stroke="url(#paBadgeBorder)"
              strokeWidth="2"
            />
            <circle cx="46" cy="43" r="34" fill="url(#paIconGlow)" />

            {/* Diagonal cyan, white & gold speed-streak trails shooting down-left */}
            <g strokeLinecap="round">
              <line x1="34" y1="45" x2="14" y2="65" stroke="#ffffff" strokeWidth="2.4" strokeOpacity="0.95" />
              <line x1="38" y1="49" x2="16" y2="71" stroke="#38bdf8" strokeWidth="2.8" strokeOpacity="0.9" />
              <line x1="44" y1="53" x2="21" y2="76" stroke="#f59e0b" strokeWidth="2.6" strokeOpacity="0.95" />
              <line x1="31" y1="39" x2="17" y2="53" stroke="#7dd3fc" strokeWidth="1.6" strokeOpacity="0.8" />
              <line x1="48" y1="57" x2="29" y2="76" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.65" />
              <line x1="51" y1="62" x2="36" y2="77" stroke="#0ea5e9" strokeWidth="1.2" strokeOpacity="0.45" />
            </g>

            {/* Outer translucent isometric cyan crystal prism */}
            <g filter="url(#paSoftGlow)">
              <polygon
                points="65,21 44,24 30,38 33,57 52,55 66,40"
                fill="url(#paPrismSide)"
                stroke="#7dd3fc"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Inner glowing golden-orange core cube */}
              <polygon
                points="50,33 58,38 50,43 42,38"
                fill="#fef08a"
              />
              <polygon
                points="42,38 50,43 50,52 42,47"
                fill="url(#paGoldCube)"
              />
              <polygon
                points="58,38 50,43 50,52 58,47"
                fill="#d97706"
              />
              {/* Glossy upper crystal facet overlays & crisp bevel ridges */}
              <polygon
                points="65,21 44,24 50,37 66,40"
                fill="url(#paPrismTop)"
                fillOpacity="0.58"
              />
              <polyline
                points="30,38 50,37 65,21"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <line x1="50" y1="37" x2="52" y2="55" stroke="#bae6fd" strokeWidth="1.3" strokeOpacity="0.85" />
              <polygon
                points="65,21 44,24 30,38 33,57 52,55 66,40"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.1"
                strokeOpacity="0.8"
                strokeLinejoin="round"
              />
            </g>

            {/* "Prismatic Aura" lockup */}
            <text
              x="98"
              y="50"
              fill="#ffffff"
              stroke="#040814"
              strokeWidth="5.5"
              paintOrder="stroke fill"
              fontFamily="Plus Jakarta Sans, Bricolage Grotesque, system-ui, sans-serif"
              fontWeight="800"
              fontSize="41"
              letterSpacing="-0.5"
            >
              Prismatic{' '}
              <tspan fill="url(#paAuraTextGrad)">Aura</tspan>
            </text>

            {/* Subtitle: "TỐC ĐỘ ÁNH SÁNG - AI CỬ CHỈ" */}
            <text
              x="100"
              y="74"
              fill="#67c3f3"
              stroke="#040814"
              strokeWidth="3.5"
              paintOrder="stroke fill"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="12.5"
              letterSpacing="2.4"
            >
              TỐC ĐỘ ÁNH SÁNG - AI CỬ CHỈ
            </text>
          </svg>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="title-wallet-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            title="Mở túi đồ & cửa hàng skin"
            className="chamfer-sm flex h-11 items-center gap-1.5 bg-[#0b152c]/95 border border-[#facc15]/50 hover:border-[#facc15] px-3 font-mono-num text-sm font-extrabold text-[#facc15] tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Coins className="h-4 w-4 shrink-0" />
            <span>{walletCoins} xu</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            tabIndex={-1}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="chamfer-sm flex h-11 w-11 items-center justify-center bg-[#0b152c]/95 border border-[#00f0ff]/40 text-[#e2f2ff] hover:border-[#00f0ff] hover:text-[#00f0ff] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Main Content Region: Left Asymmetric Control Deck (leaves right/lower showcase clear) */}
      <div className="my-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 max-w-6xl w-full mx-auto">
        <div className="pointer-events-auto w-full max-w-[560px] flex flex-col gap-3.5">
          {/* Level Selector Panel */}
          <div className="chamfer-panel bg-[#0a1328]/92 border-2 border-[#00f0ff]/35 p-3.5 sm:p-4 shadow-[0_14px_32px_rgba(3,6,18,0.68)]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-mono-num text-xs font-bold uppercase tracking-[0.16em] text-[#7dd3fc]">
                CHỌN MÀN CHƠI
              </span>
              <span className="font-mono-num text-xs font-bold text-[#ffb800] tabular-nums">
                {currentLevel.isEndless
                  ? `KỶ LỤC ${Math.round(bestRecords[currentLevel.id] ?? 0)}m`
                  : `TỐT NHẤT ${Math.round(bestRecords[currentLevel.id] ?? 0)}%`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LEVELS.map((lvl, idx) => {
                const active = idx === selectedLevelIndex;
                const rec = Math.round(bestRecords[lvl.id] ?? 0);
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(idx)}
                    className={`chamfer-sm text-left p-2.5 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#122a52] border-[#00f0ff] text-white'
                        : 'bg-[#081022]/90 border-white/12 text-[#b8c7e0] hover:border-[#00f0ff]/50 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold leading-tight truncate">
                        {lvl.name}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-num tabular-nums">
                      <span className={active ? 'text-[#00f0ff]' : 'text-[#7c93b8]'}>
                        {lvl.difficulty}
                      </span>
                      <span className="text-[#ffb800]">{lvl.isEndless ? `${rec}m` : `${rec}%`}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#c7d7f0]">
              <span className="truncate">{currentLevel.subtitle}</span>
              <span className="flex items-center gap-0.5 shrink-0 text-[#ffb800]">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-3.5 w-3.5"
                    fill={i < currentLevel.difficultyStars ? '#ffb800' : 'none'}
                  />
                ))}
              </span>
            </div>
          </div>

          {/* Equipped Pixel Character & Inventory Bag + Primary Actions */}
          <div className="chamfer-panel bg-[#0a1328]/92 border-2 border-white/15 p-3.5 sm:p-4 shadow-[0_14px_32px_rgba(3,6,18,0.68)]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="chamfer-sm flex h-[56px] w-[62px] shrink-0 items-center justify-center bg-[#0d1c3c] border border-[#00f0ff]/45">
                  <CubeSkinPreview skin={equippedSkin} size={36} pose="run" animated />
                </div>
                <div className="min-w-0">
                  <div className="font-mono-num text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
                    NHÂN VẬT · {equippedSkin.rarity}
                  </div>
                  <div className="font-display text-base font-extrabold text-white truncate">
                    {equippedSkin.name}
                  </div>
                  <div className="text-[11px] text-[#94a3b8] truncate">
                    {equippedSkin.subtitle}
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="open-inventory-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenInventory();
                }}
                className="chamfer-sm flex items-center gap-1.5 bg-[#122242] border border-[#facc15]/60 hover:border-[#facc15] hover:bg-[#1a2f59] text-[#fde047] font-mono-num text-xs font-extrabold px-3 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              >
                <Backpack className="h-4 w-4 shrink-0" />
                <span>TÚI ĐỒ ({ownedSkins.length}/{CUBE_SKINS.length})</span>
              </button>
            </div>

            {/* Quick-equip row for owned skins (initially only Adam & Eva) */}
            <div className="flex items-center gap-1.5 mb-3.5 overflow-x-auto pb-0.5">
              {ownedSkins.slice(0, 4).map((skin) => {
                const active = skin.id === selectedSkinId;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => onSelectSkin(skin.id)}
                    aria-label={`Chọn nhân vật ${skin.name}`}
                    className={`chamfer-sm flex items-center gap-1.5 px-2.5 py-1 border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#152d57] border-[#00f0ff] text-white'
                        : 'bg-[#081022]/90 border-white/12 text-[#94a3b8] hover:border-white/35 hover:text-white'
                    }`}
                  >
                    <CubeSkinPreview skin={skin} size={22} pose="idle" />
                    <span>{skin.name}</span>
                  </button>
                );
              })}
              {ownedSkins.length > 4 && (
                <button
                  type="button"
                  onClick={onOpenInventory}
                  className="chamfer-sm px-2.5 py-1.5 border border-white/15 bg-[#081022]/90 font-mono-num text-[11px] font-bold text-[#7dd3fc] hover:border-[#00f0ff] cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                >
                  +{ownedSkins.length - 4} khác
                </button>
              )}
            </div>

            {/* Primary Menu Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr_auto] gap-2">
              <button
                ref={resumeHoldBoxRef}
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStartGame();
                }}
                title={aiReady ? 'Bắt đầu chơi (Enter / Space / Giữ 👍 1s)' : 'Bắt đầu chơi (Enter / Space)'}
                className="chamfer-sm relative overflow-hidden flex items-center justify-center gap-2.5 bg-[#00f0ff] hover:bg-[#4df6ff] active:translate-y-[1px] text-[#050b18] font-display font-extrabold text-base tracking-wide py-3 px-5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <div
                  ref={resumeHoldBarRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 origin-left bg-[#a3e635]"
                  style={{ transform: 'scaleX(0)' }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2.5">
                  <Play className="h-5 w-5 fill-current" />
                  CHƠI NGAY
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCamera();
                }}
                disabled={aiBusy}
                className={`chamfer-sm flex items-center justify-center gap-2 font-bold text-sm py-3 px-4 border-2 transition-colors cursor-pointer whitespace-nowrap ${
                  aiReady
                    ? 'bg-[#0d2e28] border-[#2ceaa3] text-[#2ceaa3] hover:bg-[#134239]'
                    : 'bg-[#12203d] border-[#ffb800] text-[#ffd23f] hover:bg-[#1a2e54]'
                } disabled:opacity-60`}
              >
                <Camera className="h-4 w-4 shrink-0" />
                <span>{cameraBtnLabel}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenAILab();
                }}
                title="Phòng thử & kiểm tra cử chỉ AI"
                aria-label="Kiểm tra AI"
                className="chamfer-sm flex items-center justify-center gap-1.5 bg-[#0e1933] border border-white/25 hover:border-[#00f0ff] text-[#e2f2ff] hover:text-[#00f0ff] font-bold text-sm py-3 px-3.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sliders className="h-4 w-4 shrink-0" />
                <span className="sm:hidden lg:inline">THỬ AI</span>
              </button>
            </div>

            {/* Dedicated Practice / Skill-Test Room entry */}
            <button
              type="button"
              data-testid="start-training-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartTraining();
              }}
              className="mt-2 w-full chamfer-sm flex items-center justify-between gap-2 bg-[#082420]/95 border border-[#2ceaa3]/65 hover:border-[#2ceaa3] hover:bg-[#0d3830] active:translate-y-[1px] px-3.5 py-2.5 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 font-display text-sm font-extrabold text-[#2ceaa3] tracking-wide whitespace-nowrap">
                <Crosshair className="h-4 w-4 shrink-0" />
                PHÒNG LUYỆN TẬP
              </span>
              <span className="font-mono-num text-[10.5px] font-bold text-[#a7f3d0] truncate">
                VÔ HẠN ĐẠN · BẤT TỬ · THỬ FULL {CUBE_SKINS.length} SKIN
              </span>
            </button>

            {aiError && (
              <div className="mt-2.5 text-xs bg-[#2a0c1d] border border-[#ff2e63]/60 px-3 py-2 text-[#ffd6e0] space-y-1">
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
        </div>

        {/* Compact Right Gesture Legend Card (Desktop only) */}
        <div className="hidden lg:block pointer-events-auto w-[320px] chamfer-panel bg-[#0a1328]/88 border border-white/15 p-3.5 shadow-[0_14px_32px_rgba(3,6,18,0.62)]">
          <div className="flex items-center gap-2 mb-2.5 text-xs font-mono-num font-bold uppercase tracking-[0.12em] text-[#7dd3fc] whitespace-nowrap">
            <Hand className="h-4 w-4 shrink-0 text-[#00f0ff]" />
            TAY PHẢI · 6 CỬ CHỈ AI
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#2ceaa3]">✊ Khác</span>
              <span className="font-mono-num text-[#cbd5e1]">CHẠY</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#00f0ff]">☝ 1 ngón</span>
              <span className="font-mono-num text-[#cbd5e1]">NHẢY 1 LẦN</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#ffb800]">✌ 2 ngón</span>
              <span className="font-mono-num text-[#cbd5e1]">NHẢY 2 LẦN</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#e85cff]">✋ Xòe cả bàn tay</span>
              <span className="font-mono-num text-[#cbd5e1]">LÉP XUỐNG</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-1">
              <span className="font-bold text-[#ff4d6d]">👎 Ngón cái xuống</span>
              <span className="font-mono-num text-[#cbd5e1]">TẠM DỪNG (1s)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#a3e635]">👍 Ngón cái lên</span>
              <span className="font-mono-num text-[#cbd5e1]">CHƠI (1s) / KAME</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin: Single flat borderless inline control hint */}
      <div className="text-center text-[11px] sm:text-xs font-mono-num text-[#cbd5e1]/90 tracking-wide hud-stroke">
        1 ngón / Space: Nhảy · 2 ngón / W: Nhảy đôi · Xòe tay / ↓ / S: Lép · 👍 / F: Tuyệt chiêu (3 đạn) · Q: Đại chiêu 60m (5 đạn) · B: Bất tử 10s · 👎 / P: Dừng
      </div>
    </div>
  );
}
