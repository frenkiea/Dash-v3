import { useMemo, useState } from 'react';
import { Backpack, Check, Coins, Lock, Shield, ShoppingBag, X } from 'lucide-react';
import { CUBE_SKINS } from '../game/levels';
import type { PixelAnimState } from '../game/pixelCharacter';
import type { CubeSkin, SkinRarity } from '../game/types';
import { CubeSkinPreview } from './CubeSkinPreview';

interface InventoryModalProps {
  walletCoins: number;
  unlockedSkinIds: string[];
  selectedSkinId: string;
  onSelectSkin: (id: string) => void;
  onBuySkin: (skin: CubeSkin) => boolean;
  onClose: () => void;
}

const RARITY_COLOR: Record<SkinRarity, string> = {
  'Mặc định': 'text-[#86efac]',
  'Phổ thông': 'text-[#7dd3fc]',
  'Hiếm': 'text-[#38bdf8]',
  'Sử thi': 'text-[#d8b4fe]',
  'Huyền thoại': 'text-[#fde047]',
};

const POSE_OPTIONS: Array<{ id: PixelAnimState; label: string }> = [
  { id: 'run', label: 'Chạy' },
  { id: 'jump_up', label: 'Nhảy' },
  { id: 'duck', label: 'Lép' },
  { id: 'cast', label: 'Tung chiêu' },
  { id: 'idle', label: 'Đứng' },
];

export function InventoryModal({
  walletCoins,
  unlockedSkinIds,
  selectedSkinId,
  onSelectSkin,
  onBuySkin,
  onClose,
}: InventoryModalProps) {
  const [previewSkinId, setPreviewSkinId] = useState<string>(selectedSkinId);
  const [pose, setPose] = useState<PixelAnimState>('run');
  const [previewForm, setPreviewForm] = useState<boolean>(false);
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null);

  const unlockedSet = useMemo(() => new Set(unlockedSkinIds), [unlockedSkinIds]);
  const ownedSkins = useMemo(
    () => CUBE_SKINS.filter((s) => unlockedSet.has(s.id)),
    [unlockedSet]
  );
  const shopSkins = useMemo(
    () => CUBE_SKINS.filter((s) => !unlockedSet.has(s.id)),
    [unlockedSet]
  );

  const previewSkin =
    CUBE_SKINS.find((s) => s.id === previewSkinId) ??
    CUBE_SKINS.find((s) => s.id === selectedSkinId) ??
    CUBE_SKINS[0];
  const previewOwned = unlockedSet.has(previewSkin.id);
  const previewEquipped = previewSkin.id === selectedSkinId;
  const canAffordPreview = walletCoins >= previewSkin.price;

  const handlePurchase = (skin: CubeSkin) => {
    const ok = onBuySkin(skin);
    if (ok) {
      setPreviewSkinId(skin.id);
      setJustBoughtId(skin.id);
      window.setTimeout(() => {
        setJustBoughtId((cur) => (cur === skin.id ? null : cur));
      }, 1500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#030712]/88 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Túi đồ và cửa hàng skin nhân vật"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[92vh] flex flex-col bg-[#060d1f] border border-[#00f0ff]/45 shadow-[0_28px_80px_rgba(0,0,0,0.92)] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#09132b] border-b border-white/12">
          <div className="flex items-center gap-2.5 min-w-0">
            <Backpack className="h-5 w-5 text-[#00f0ff] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight truncate">
                Túi Đồ &amp; Cửa Hàng Nhân Vật
              </h2>
              <p className="font-mono-num text-[11px] text-[#94a3b8] tabular-nums">
                Đã mở khóa {ownedSkins.length}/{CUBE_SKINS.length} skin · Nhặt xu khi chạy để mở khóa nhân vật anime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              data-testid="inventory-wallet"
              className="flex items-center gap-1.5 bg-[#050b18] border border-[#facc15]/50 px-3 py-1.5 font-mono-num text-sm font-extrabold text-[#facc15] tabular-nums"
            >
              <Coins className="h-4 w-4 shrink-0 text-[#facc15]" />
              <span>{walletCoins} xu</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng túi đồ"
              className="flex h-10 w-10 items-center justify-center bg-[#050b18] border border-white/20 hover:border-[#00f0ff] text-[#cbd5e1] hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Live Animated Preview Stage */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#040a18] border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`relative flex h-[96px] w-[104px] shrink-0 flex-col items-center justify-end bg-[#070f24] border pb-2 overflow-hidden transition-colors ${
                previewForm ? 'border-[#facc15]/80 shadow-[0_0_24px_rgba(250,204,21,0.28)]' : 'border-white/15'
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-[#0e1f44] border-t border-[#00f0ff]/45"
              />
              <div className="relative z-10 flex items-center justify-center">
                <CubeSkinPreview
                  skin={previewSkin}
                  size={50}
                  pose={pose}
                  invincible={previewForm}
                  animated
                />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-mono-num text-[11px] font-bold tracking-wide flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className={RARITY_COLOR[previewSkin.rarity]}>{previewSkin.rarity}</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-[#38bdf8]">{previewSkin.subtitle}</span>
                <span className="text-white/25" aria-hidden="true">·</span>
                <span className="text-[#cbd5e1] tabular-nums">
                  {previewOwned
                    ? previewEquipped
                      ? 'Đang trang bị'
                      : 'Đã sở hữu'
                    : `${previewSkin.price} xu`}
                </span>
              </div>
              <h3 className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold text-white truncate">
                {previewSkin.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#cbd5e1]/85 line-clamp-2 max-w-2xl">
                {previewSkin.description}
              </p>

              {/* Interactive Pose & Form Preview Switcher */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {POSE_OPTIONS.map((opt) => {
                  const active = pose === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPose(opt.id)}
                      className={`px-2.5 py-1 text-[11px] font-mono-num font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#10264c] border-[#00f0ff] text-[#00f0ff]'
                          : 'bg-[#070f22] border-white/15 text-[#94a3b8] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setPreviewForm((v) => !v)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono-num font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    previewForm
                      ? 'bg-[#2a2104] border-[#facc15] text-[#fef08a]'
                      : 'bg-[#070f22] border-white/15 text-[#94a3b8] hover:text-[#fde047]'
                  }`}
                >
                  <Shield className="h-3 w-3" />
                  {previewSkin.skills ? `Dạng ${previewSkin.skills.formShort}` : 'Dạng Bất Tử'}
                </button>
              </div>
            </div>
          </div>

          <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
            {previewOwned ? (
              <button
                type="button"
                disabled={previewEquipped}
                onClick={() => onSelectSkin(previewSkin.id)}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 font-display text-sm font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  previewEquipped
                    ? 'bg-[#0b2a24] border border-[#2ceaa3] text-[#2ceaa3] cursor-default'
                    : 'bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#040a16] cursor-pointer'
                }`}
              >
                <Check className="h-4 w-4" />
                {justBoughtId === previewSkin.id
                  ? 'Đã mở khóa!'
                  : previewEquipped
                    ? 'Đang trang bị'
                    : 'Trang bị ngay'}
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAffordPreview}
                onClick={() => handlePurchase(previewSkin)}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 font-display text-sm font-extrabold whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                  canAffordPreview
                    ? 'bg-[#facc15] hover:bg-[#fde047] text-[#050b18] cursor-pointer'
                    : 'bg-[#0e172c] border border-white/15 text-[#64748b] cursor-not-allowed'
                }`}
              >
                {canAffordPreview ? (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Mở khóa ({previewSkin.price})
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Thiếu {previewSkin.price - walletCoins} xu
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body: Top Owned Bag -> Hairline Divider -> Bottom 3-Column Shop Grid */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
          {/* Top Section: Skin Đã Sở Hữu (Starts strictly with Adam & Eva) */}
          <section aria-label="Skin đã sở hữu">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-mono-num text-xs font-extrabold uppercase tracking-[0.14em] text-[#7dd3fc]">
                Skin đã sở hữu
              </h3>
              <span className="font-mono-num text-xs text-[#94a3b8] tabular-nums">
                {ownedSkins.length} trang phục trong túi
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {ownedSkins.map((skin) => {
                const isEquipped = skin.id === selectedSkinId;
                const isPreviewing = skin.id === previewSkin.id;
                return (
                  <div
                    key={skin.id}
                    data-testid={`owned-skin-${skin.id}`}
                    onClick={() => setPreviewSkinId(skin.id)}
                    className={`flex flex-col justify-between p-4 border transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-[#0b1b38] border-[#00f0ff] shadow-[0_0_20px_rgba(0,240,255,0.16)]'
                        : isPreviewing
                          ? 'bg-[#0a162f] border-white/45'
                          : 'bg-[#070f22] border-white/12 hover:border-[#00f0ff]/55'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-3.5">
                        <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center bg-[#040915] border border-white/15 overflow-hidden">
                          <CubeSkinPreview
                            skin={skin}
                            size={36}
                            pose={isEquipped ? 'run' : 'idle'}
                            animated={isEquipped}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-base font-extrabold text-white truncate">
                            {skin.name}
                          </div>
                          <div className="mt-0.5 font-mono-num text-[11px] font-bold text-[#38bdf8] truncate">
                            {skin.subtitle}
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                        {skin.description}
                      </p>

                      {skin.skills && (
                        <div className="mt-3 bg-[#040916] border border-white/12 px-3 py-2 space-y-1 font-mono-num text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#94a3b8]">[F]</span>
                            <span className="font-bold truncate" style={{ color: skin.skills.beamColor }}>
                              {skin.skills.beamName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#94a3b8]">[Q]</span>
                            <span className="font-bold truncate" style={{ color: skin.skills.orbColor }}>
                              {skin.skills.orbName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#94a3b8]">[B]</span>
                            <span className="font-bold truncate" style={{ color: skin.skills.formColor }}>
                              {skin.skills.formName}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className={`font-mono-num text-xs font-bold ${RARITY_COLOR[skin.rarity]}`}>
                        {skin.price === 0 ? 'Mặc định' : skin.rarity}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewSkinId(skin.id);
                          onSelectSkin(skin.id);
                        }}
                        className={`px-3.5 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap transition-colors ${
                          isEquipped
                            ? 'bg-[#0b2a24] border border-[#2ceaa3] text-[#2ceaa3] cursor-default'
                            : 'bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#050b18] cursor-pointer'
                        }`}
                      >
                        {isEquipped ? 'Đang dùng' : 'Trang bị'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Hairline Divider */}
          <div className="border-t border-white/12" />

          {/* Bottom Section: 3-Column Dark Reference Shop Grid */}
          <section aria-label="Cửa hàng skin">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-mono-num text-xs font-extrabold uppercase tracking-[0.14em] text-[#facc15]">
                Cửa hàng skin · Mở khóa bằng xu
              </h3>
              <span className="font-mono-num text-xs text-[#94a3b8] tabular-nums">
                {shopSkins.length > 0 ? `Còn ${shopSkins.length} skin` : 'Đã mở khóa toàn bộ!'}
              </span>
            </div>

            {shopSkins.length === 0 ? (
              <div className="bg-[#070f22] border border-[#2ceaa3]/40 p-6 text-center text-sm text-[#a7f3d0]">
                Bạn đã sưu tầm đủ toàn bộ {CUBE_SKINS.length} skin nhân vật!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {shopSkins.map((skin) => {
                  const canAfford = walletCoins >= skin.price;
                  const missing = Math.max(0, skin.price - walletCoins);
                  const isPreviewing = skin.id === previewSkin.id;
                  return (
                    <div
                      key={skin.id}
                      data-testid={`shop-skin-${skin.id}`}
                      onClick={() => setPreviewSkinId(skin.id)}
                      className={`flex flex-col justify-between p-4 border transition-colors cursor-pointer ${
                        isPreviewing
                          ? 'bg-[#0c1630] border-[#facc15]/85'
                          : canAfford
                            ? 'bg-[#081124] border-white/18 hover:border-[#facc15]/70'
                            : 'bg-[#070e1f] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div>
                        {/* Card Top Row: Crisp 64x64 Square Sprite Box + Corner Lock + Title & Cyan Tag */}
                        <div className="flex items-center gap-3.5">
                          <div className="relative flex h-[64px] w-[64px] shrink-0 items-center justify-center bg-[#040814] border border-white/15 overflow-hidden">
                            <CubeSkinPreview
                              skin={skin}
                              size={36}
                              pose={isPreviewing ? 'run' : 'idle'}
                              animated={isPreviewing}
                            />
                            <span
                              aria-hidden="true"
                              className="absolute right-0.5 top-0.5 flex h-[18px] w-[18px] items-center justify-center bg-[#060b16]/90 border border-[#facc15]/70 text-[#facc15]"
                            >
                              <Lock className="h-2.5 w-2.5" />
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="font-display text-base font-extrabold text-white truncate">
                              {skin.name}
                            </div>
                            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-[#38bdf8] truncate">
                              {skin.subtitle}
                            </div>
                          </div>
                        </div>

                        {/* Crisp Description */}
                        <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                          {skin.description}
                        </p>

                        {/* Signature Anime Skill Kit Table (real working keys [F], [Q], [B]!) */}
                        {skin.skills && (
                          <div className="mt-3 bg-[#040916] border border-white/12 px-3 py-2 space-y-1 font-mono-num text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#94a3b8]">[F]</span>
                              <span
                                className="font-bold truncate"
                                style={{ color: skin.skills.beamColor }}
                              >
                                {skin.skills.beamName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#94a3b8]">[Q]</span>
                              <span
                                className="font-bold truncate"
                                style={{ color: skin.skills.orbColor }}
                              >
                                {skin.skills.orbName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#94a3b8]">[B]</span>
                              <span
                                className="font-bold truncate"
                                style={{ color: skin.skills.formColor }}
                              >
                                {skin.skills.formName}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Card Bottom Row: Price (Left) & Golden Unlock / Missing Button (Right) */}
                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-mono-num text-xs font-extrabold text-[#facc15] tabular-nums whitespace-nowrap">
                          <Coins className="h-3.5 w-3.5 shrink-0 text-[#facc15]" />
                          <span>{skin.price} xu</span>
                        </div>

                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePurchase(skin);
                          }}
                          className={`px-3.5 py-1.5 font-mono-num text-xs font-extrabold tabular-nums whitespace-nowrap transition-colors ${
                            canAfford
                              ? 'bg-[#facc15] hover:bg-[#fde047] text-[#050b18] cursor-pointer'
                              : 'bg-[#0b1326] border border-white/15 text-[#64748b] cursor-not-allowed'
                          }`}
                        >
                          {canAfford ? `Mở khóa (${skin.price})` : `Thiếu ${missing} xu`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
