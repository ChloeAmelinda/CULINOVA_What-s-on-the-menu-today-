import { useEffect, useId, useRef, useState } from 'react';
import { Check, Monitor, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { OLIPOP_THEMES, useTheme, type ColorMode } from '../context/ThemeContext';
import { useHolidayFxControl } from './HolidayBackground';

const COLOR_MODES: { id: ColorMode; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Sáng', Icon: Sun },
  { id: 'dark', label: 'Tối', Icon: Moon },
  { id: 'system', label: 'Hệ thống', Icon: Monitor },
];

export function ThemeSwitcher({
  compact = false,
  variant = 'compact',
}: {
  compact?: boolean;
  variant?: 'compact' | 'popover' | 'panel';
}) {
  const uid = useId();
  const { theme, setTheme, currentTheme, colorMode, setColorMode, resolvedColorMode } = useTheme();
  const { holidayFxEnabled, toggleHolidayFx } = useHolidayFxControl();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const classicThemes = OLIPOP_THEMES.filter((t) => t.group === 'classic');
  const holidayThemes = OLIPOP_THEMES.filter((t) => t.group === 'holiday');

  if (variant === 'popover') {
    const ModeIcon = resolvedColorMode === 'dark' ? Moon : Sun;
    return (
      <div ref={rootRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label="Chế độ sáng tối, bảng màu và hiệu ứng lễ hội"
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-sand-border bg-white px-3 text-xs font-extrabold text-forest transition hover:border-forest focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
        >
          <ModeIcon className="h-4 w-4 shrink-0" />
          <span
            className="h-3.5 w-3.5 shrink-0 rounded-full border border-forest/25"
            style={{
              background: `linear-gradient(135deg, ${currentTheme.heroHex} 0 55%, ${currentTheme.accentHex} 55% 100%)`,
            }}
          />
          {currentTheme.emoji && (
            <span aria-hidden="true" className="text-sm leading-none">
              {currentTheme.emoji}
            </span>
          )}
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              role="dialog"
              aria-label="Cài đặt giao diện và chủ đề"
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 z-50 mt-2.5 w-[304px] max-w-[calc(100vw-2rem)] space-y-3.5 rounded-2xl border border-sand-border p-4"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              {/* Nhóm 1: Chế độ hiển thị Sáng / Tối / Hệ thống */}
              <div>
                <p className="mb-2 text-[11px] font-extrabold tracking-wider text-sage uppercase">
                  Chế độ hiển thị
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-full border border-sand-border/80 bg-cream p-1">
                  {COLOR_MODES.map(({ id, label, Icon }) => {
                    const active = colorMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setColorMode(id)}
                        aria-pressed={active}
                        className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-full px-2 text-[11px] font-extrabold transition focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none ${
                          active ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-white/60'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nhóm 2: 4 Bảng màu Olipop */}
              <div className="border-t border-sand-border/80 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-sage uppercase">
                    <Palette className="h-3.5 w-3.5 text-forest" />
                    Bảng màu Olipop
                  </p>
                  <span className="text-[10px] font-bold text-sage">4 màu</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {classicThemes.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        aria-pressed={active}
                        className={`flex h-9 cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 text-left text-xs font-extrabold transition focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none ${
                          active
                            ? 'border-forest bg-pop-mint/60 text-forest'
                            : 'border-sand-border bg-cream/70 text-forest hover:border-forest/50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-forest/20"
                            style={{
                              background: `linear-gradient(135deg, ${opt.heroHex} 0 55%, ${opt.accentHex} 55% 100%)`,
                            }}
                          />
                          <span className="truncate">{opt.shortLabel}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-forest" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nhóm 3: 5 Chủ đề Ngày lễ */}
              <div className="border-t border-sand-border/80 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-sage uppercase">
                    <Sparkles className="h-3.5 w-3.5 text-crimson" />
                    Chủ đề Ngày lễ
                  </p>
                  <span className="text-[10px] font-bold text-sage">5 chủ đề</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {holidayThemes.map((opt) => {
                    const active = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTheme(opt.id)}
                        aria-pressed={active}
                        className={`flex h-9 cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-2.5 text-left text-xs font-extrabold transition focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none ${
                          active
                            ? 'border-forest bg-pop-mint/60 text-forest'
                            : 'border-sand-border bg-cream/70 text-forest hover:border-forest/50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span aria-hidden="true" className="shrink-0">
                            {opt.emoji}
                          </span>
                          <span className="truncate">{opt.shortLabel}</span>
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-forest" />}
                      </button>
                    );
                  })}
                </div>

                {/* Công tắc Bật/Tắt Hiệu ứng Lễ hội — luôn khả dụng cả khi tự bật theo ngày lễ thực tế */}
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-sand-border bg-cream/70 px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-forest">Hiệu ứng lễ hội</p>
                    <p className="text-[10px] font-semibold text-sage">
                      {holidayFxEnabled ? 'Đang bật nền & hạt rơi nhẹ' : 'Đã tắt chuyển động nền'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={holidayFxEnabled}
                    aria-label="Bật hoặc tắt hiệu ứng lễ hội"
                    onClick={toggleHolidayFx}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none ${
                      holidayFxEnabled
                        ? 'border-forest bg-forest'
                        : 'border-sand-border bg-sand-border/70'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-[#FFFFFF] shadow-xs transition-transform ${
                        holidayFxEnabled ? 'translate-x-5.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (variant === 'panel') {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {COLOR_MODES.map(({ id, label, Icon }) => {
            const active = colorMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setColorMode(id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold transition focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none ${
                  active
                    ? 'border-lime-pop bg-lime-pop text-[#14433D]'
                    : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {OLIPOP_THEMES.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                title={opt.label}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none ${
                  active
                    ? 'border-white bg-[#FFFFFF] text-[#14433D] shadow-sm'
                    : 'border-white/25 bg-white/10 text-white/95 hover:bg-white/20'
                }`}
              >
                {opt.emoji ? (
                  <span aria-hidden="true">{opt.emoji}</span>
                ) : (
                  <span
                    className="h-3 w-3 rounded-full border border-white/60"
                    style={{
                      background: `linear-gradient(135deg, ${opt.heroHex} 0 55%, ${opt.accentHex} 55% 100%)`,
                    }}
                  />
                )}
                <span>{opt.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 rounded-full border border-sand-border bg-white/95 px-2 py-1 shadow-2xs"
      role="group"
      aria-label="Đổi màu nền giao diện chính"
    >
      <Palette className="ml-1.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden="true" />
      {!compact && (
        <span className="hidden text-[11px] font-extrabold text-sage xl:inline">
          Nền: <strong className="text-forest">{currentTheme.shortLabel}</strong>
        </span>
      )}
      <div className="flex flex-wrap items-center">
        {OLIPOP_THEMES.map((opt) => {
          const active = theme === opt.id;
          return (
            <motion.button
              key={opt.id}
              type="button"
              whileHover={{ scale: 1.12 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => setTheme(opt.id)}
              title={`Đổi nền: ${opt.label}`}
              aria-label={`Đổi nền ${opt.label}`}
              aria-pressed={active}
              className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-forest/60 focus-visible:outline-none"
            >
              <span
                className="relative flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] shadow-xs"
                style={{
                  background: `linear-gradient(135deg, ${opt.heroHex} 0 55%, ${opt.accentHex} 55% 100%)`,
                  borderColor: active ? '#14433D' : '#FFFFFF',
                }}
              >
                {opt.emoji && <span aria-hidden="true">{opt.emoji}</span>}
                {active && (
                  <motion.span
                    layoutId={`active-theme-ring-${uid}`}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="pointer-events-none absolute -inset-1 rounded-full border-2 border-forest"
                  />
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
