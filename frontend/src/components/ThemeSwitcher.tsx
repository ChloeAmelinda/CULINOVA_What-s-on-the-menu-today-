import { useEffect, useId, useRef, useState } from 'react';
import { Monitor, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { OLIPOP_THEMES, useTheme, type ColorMode } from '../context/ThemeContext';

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
          aria-label="Chế độ sáng tối và màu nền lễ hội"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-sand-border bg-white px-2.5 text-xs font-extrabold text-forest transition hover:border-forest"
        >
          <ModeIcon className="h-3.5 w-3.5 shrink-0" />
          <span
            className="h-3.5 w-3.5 rounded-full border border-forest/30"
            style={{
              background: `linear-gradient(135deg, ${currentTheme.heroHex} 0 55%, ${currentTheme.accentHex} 55% 100%)`,
            }}
          />
          {currentTheme.emoji && <span aria-hidden="true">{currentTheme.emoji}</span>}
        </button>

        {open && (
          <div className="absolute right-0 z-50 mt-2 w-72 space-y-3 rounded-2xl border border-sand-border bg-white p-3.5 shadow-xl">
            <div>
              <p className="mb-1.5 text-[11px] font-extrabold tracking-wide text-sage uppercase">
                Chế độ hiển thị
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-full bg-cream p-1">
                {COLOR_MODES.map(({ id, label, Icon }) => {
                  const active = colorMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setColorMode(id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-extrabold transition ${
                        active ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-white/60'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-extrabold tracking-wide text-sage uppercase">
                Nền Olipop
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {classicThemes.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-extrabold transition ${
                        active
                          ? 'border-forest bg-pop-mint/60 text-forest'
                          : 'border-sand-border bg-cream text-forest hover:border-forest/50'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-forest/20"
                        style={{
                          background: `linear-gradient(135deg, ${opt.heroHex} 0 55%, ${opt.accentHex} 55% 100%)`,
                        }}
                      />
                      <span className="truncate">{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-extrabold tracking-wide text-sage uppercase">
                <Sparkles className="h-3 w-3 text-crimson" /> Nền Ngày lễ
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {holidayThemes.map((opt) => {
                  const active = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-xs font-extrabold transition ${
                        active
                          ? 'border-forest bg-pop-mint/60 text-forest'
                          : 'border-sand-border bg-cream text-forest hover:border-forest/50'
                      }`}
                    >
                      <span aria-hidden="true">{opt.emoji}</span>
                      <span className="truncate">{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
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
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition ${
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
              className="relative flex h-8 w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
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
