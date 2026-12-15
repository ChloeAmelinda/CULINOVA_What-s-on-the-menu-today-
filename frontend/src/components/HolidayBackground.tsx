import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Sparkles, X } from 'lucide-react';
import { useTheme, type OlipopThemeId } from '../context/ThemeContext';

export type HolidayMode =
  | 'default'
  | 'christmas'
  | 'lunar-new-year'
  | 'valentine'
  | 'mid-autumn'
  | 'halloween';

type HolidaySelection = 'auto' | HolidayMode;

interface HolidayOptionMeta {
  id: HolidaySelection;
  emoji: string;
  label: string;
  shortLabel: string;
  themeId?: OlipopThemeId;
}

const HOLIDAY_OPTIONS: readonly HolidayOptionMeta[] = [
  { id: 'auto', emoji: '✨', label: 'Tự động theo ngày', shortLabel: 'Tự động' },
  { id: 'christmas', emoji: '❄️', label: 'Giáng Sinh (15–26/12)', shortLabel: 'Giáng Sinh', themeId: 'christmas' },
  { id: 'lunar-new-year', emoji: '🌸', label: 'Tết Nguyên Đán', shortLabel: 'Tết Việt', themeId: 'lunar-new-year' },
  { id: 'valentine', emoji: '🩷', label: 'Valentine (10–15/02)', shortLabel: 'Valentine', themeId: 'valentine' },
  { id: 'mid-autumn', emoji: '🌕', label: 'Trung Thu (Tháng 9)', shortLabel: 'Trung Thu', themeId: 'mid-autumn' },
  { id: 'halloween', emoji: '🎃', label: 'Halloween (25/10–01/11)', shortLabel: 'Halloween', themeId: 'halloween' },
  { id: 'default', emoji: '☀️', label: 'Ngày thường (Tắt lễ)', shortLabel: 'Ngày thường' },
];

const LUNAR_NEW_YEAR_DATES: Record<number, string> = {
  2025: '2025-01-29',
  2026: '2026-02-17',
  2027: '2027-02-06',
  2028: '2028-01-26',
  2029: '2029-02-13',
  2030: '2030-02-03',
};

const ENABLED_STORAGE_KEY = 'culinova.holidayEffectsEnabled';
const MODE_STORAGE_KEY = 'culinova.holidayPreviewMode';

function detectHolidayByDate(date = new Date()): HolidayMode {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (month === 12 && day >= 15 && day <= 26) return 'christmas';
  if (month === 2 && day >= 10 && day <= 15) return 'valentine';
  if ((month === 10 && day >= 25) || (month === 11 && day === 1)) return 'halloween';
  if (month === 9) return 'mid-autumn';

  const lnyIso = LUNAR_NEW_YEAR_DATES[year];
  if (lnyIso) {
    const lnyDate = new Date(`${lnyIso}T00:00:00`);
    const diffDays = (date.getTime() - lnyDate.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays >= -5 && diffDays <= 8) return 'lunar-new-year';
  } else if (month === 1 || (month === 2 && day <= 20)) {
    return 'lunar-new-year';
  }

  return 'default';
}

function mapThemeToHoliday(themeId: OlipopThemeId): HolidayMode | null {
  if (
    themeId === 'christmas' ||
    themeId === 'lunar-new-year' ||
    themeId === 'valentine' ||
    themeId === 'mid-autumn' ||
    themeId === 'halloween'
  ) {
    return themeId;
  }
  return null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
  size: number;
  alpha: number;
  rotation: number;
  vr: number;
  wobblePhase: number;
  flipPhase: number;
  variant: number;
}

function createParticles(count: number, width: number, height: number, mode: HolidayMode): Particle[] {
  return Array.from({ length: count }, (_, idx) => {
    const depth = 0.55 + Math.random() * 0.85;
    const upward = mode === 'valentine' || mode === 'mid-autumn';
    const speedY =
      mode === 'christmas'
        ? (0.35 + Math.random() * 0.55) * depth
        : mode === 'lunar-new-year'
          ? (0.45 + Math.random() * 0.55) * depth
          : mode === 'valentine'
            ? -(0.3 + Math.random() * 0.45) * depth
            : mode === 'mid-autumn'
              ? -(0.18 + Math.random() * 0.3) * depth
              : (0.18 + Math.random() * 0.32) * depth;

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.38 * depth,
      vy: upward ? -Math.abs(speedY) : Math.abs(speedY),
      depth,
      size:
        mode === 'mid-autumn'
          ? (idx % 4 === 0 ? 9 : 3.2) * depth
          : mode === 'valentine'
            ? (5.5 + Math.random() * 5.5) * depth
            : (4 + Math.random() * 5.2) * depth,
      alpha: (0.28 + Math.random() * 0.42) * Math.min(1, depth),
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.018,
      wobblePhase: Math.random() * Math.PI * 2 + idx,
      flipPhase: Math.random() * Math.PI * 2,
      variant: idx % 4,
    };
  });
}

function drawSixBranchSnowflake(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    const ex = Math.cos(angle) * r;
    const ey = Math.sin(angle) * r;
    ctx.moveTo(0, 0);
    ctx.lineTo(ex, ey);
    const bx = Math.cos(angle) * (r * 0.62);
    const by = Math.sin(angle) * (r * 0.62);
    const branch = r * 0.28;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle + 0.6) * branch, by + Math.sin(angle + 0.6) * branch);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(angle - 0.6) * branch, by + Math.sin(angle - 0.6) * branch);
  }
  ctx.stroke();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, mode: HolidayMode, tick: number) {
  ctx.save();
  ctx.translate(p.x, p.y);

  if (mode === 'christmas') {
    ctx.rotate(p.rotation);
    ctx.globalAlpha = Math.min(0.85, p.alpha + 0.16);
    if (p.variant === 0) {
      // Bông tuyết 6 nhánh tinh xảo màu xanh băng #BAE6FD có bóng mềm
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = Math.max(1, p.size * 0.14);
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(14, 165, 233, 0.45)';
      ctx.shadowBlur = 5;
      drawSixBranchSnowflake(ctx, p.size * 0.95);
    } else {
      // Hạt tuyết bokeh tròn đa tầng chiều sâu
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 0.72);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.55, '#BAE6FD');
      grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(2, 132, 199, 0.3)';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'lunar-new-year') {
    // Cánh hoa đào / hoa mai lật 3D mềm mại
    ctx.rotate(p.rotation);
    const tilt = 0.42 + 0.58 * Math.abs(Math.cos(tick * 0.03 + p.flipPhase));
    ctx.scale(1, tilt);
    ctx.globalAlpha = Math.min(0.82, p.alpha + 0.12);
    const isPeach = p.variant !== 2;
    const grad = ctx.createRadialGradient(0, -p.size * 0.2, 0, 0, 0, p.size);
    if (isPeach) {
      grad.addColorStop(0, '#FFE4E6');
      grad.addColorStop(0.6, '#FDA4AF');
      grad.addColorStop(1, '#F472B6');
    } else {
      grad.addColorStop(0, '#FEF9C3');
      grad.addColorStop(0.6, '#FDE047');
      grad.addColorStop(1, '#F59E0B');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 0.75);
    ctx.bezierCurveTo(p.size * 0.65, -p.size * 0.35, p.size * 0.55, p.size * 0.55, 0, p.size * 0.75);
    ctx.bezierCurveTo(-p.size * 0.55, p.size * 0.55, -p.size * 0.65, -p.size * 0.35, 0, -p.size * 0.75);
    ctx.fill();
  } else if (mode === 'valentine') {
    ctx.rotate(Math.sin(tick * 0.02 + p.wobblePhase) * 0.2);
    ctx.globalAlpha = Math.min(0.75, p.alpha + 0.08);
    const s = p.size * 0.58;
    const grad = ctx.createLinearGradient(-s, -s, s, s);
    grad.addColorStop(0, '#FCE7F3');
    grad.addColorStop(0.5, '#F9A8D4');
    grad.addColorStop(1, '#FB7185');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(219, 39, 119, 0.22)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(s * 0.85, -s * 0.5, s * 1.4, s * 0.6, 0, s * 1.35);
    ctx.bezierCurveTo(-s * 1.4, s * 0.6, -s * 0.85, -s * 0.5, 0, s * 0.3);
    ctx.fill();
  } else if (mode === 'mid-autumn') {
    if (p.variant === 0) {
      // Đèn trời (sky lantern) ấm áp thả nhẹ lên trên
      ctx.globalAlpha = Math.min(0.75, p.alpha + 0.12);
      const w = p.size * 0.72;
      const h = p.size * 0.95;
      const glow = ctx.createRadialGradient(0, h * 0.25, 1, 0, 0, h * 1.1);
      glow.addColorStop(0, '#FEF08A');
      glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.75)');
      glow.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 3);
      ctx.fill();
    } else {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(tick * 0.035 + p.wobblePhase));
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = '#FDE047';
      ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'halloween') {
    ctx.globalAlpha = Math.min(0.78, p.alpha + 0.1);
    if (p.variant === 0) {
      // Bóng dơi tí hon bay lượn nhẹ
      ctx.rotate(Math.sin(tick * 0.05 + p.wobblePhase) * 0.25);
      const s = p.size * 0.8;
      ctx.fillStyle = 'rgba(88, 28, 135, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(-s * 0.45, -s * 0.65, 0, -s * 0.12);
      ctx.quadraticCurveTo(s * 0.45, -s * 0.65, s, 0);
      ctx.quadraticCurveTo(s * 0.35, s * 0.2, 0, s * 0.32);
      ctx.quadraticCurveTo(-s * 0.35, s * 0.2, -s, 0);
      ctx.fill();
    } else {
      // Đốm lửa bokeh cam & tím huyền bí
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 0.9);
      const isViolet = p.variant === 1;
      grad.addColorStop(0, isViolet ? '#E9D5FF' : '#FFEDD5');
      grad.addColorStop(0.5, isViolet ? 'rgba(192, 132, 252, 0.7)' : 'rgba(251, 146, 60, 0.7)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function HolidayDecorOverlays({ mode }: { mode: HolidayMode }) {
  if (mode === 'christmas') {
    return (
      <>
        {/* Quầng sáng băng dịu trên cùng + dây đèn fairy-light mảnh sang trọng */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-24 opacity-60"
          style={{
            background:
              'linear-gradient(180deg, rgba(254, 243, 199, 0.38) 0%, rgba(186, 230, 253, 0.14) 55%, transparent 100%)',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 44"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 h-9 w-full opacity-70"
        >
          <path
            d="M0 4 Q180 34 360 8 T720 10 T1080 10 T1440 6"
            fill="none"
            stroke="rgba(20, 67, 61, 0.22)"
            strokeWidth="1.5"
          />
          {[120, 240, 360, 480, 600, 720, 840, 960, 1080, 1200, 1320].map((cx, i) => (
            <g key={cx}>
              <circle
                cx={cx}
                cy={i % 2 === 0 ? 18 : 13}
                r="7"
                fill={i % 3 === 0 ? 'rgba(253, 224, 71, 0.28)' : i % 3 === 1 ? 'rgba(186, 230, 253, 0.32)' : 'rgba(252, 165, 165, 0.28)'}
              />
              <circle
                cx={cx}
                cy={i % 2 === 0 ? 18 : 13}
                r="2.6"
                fill={i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#BAE6FD' : '#FCA5A5'}
              />
            </g>
          ))}
        </svg>
      </>
    );
  }

  if (mode === 'lunar-new-year') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-55"
        style={{
          background:
            'radial-gradient(circle at 0% 0%, rgba(251, 113, 133, 0.18), transparent 36%), radial-gradient(circle at 100% 0%, rgba(250, 204, 21, 0.18), transparent 36%)',
        }}
      />
    );
  }

  if (mode === 'mid-autumn') {
    return (
      <div
        aria-hidden="true"
        className="absolute top-12 right-8 h-24 w-24 rounded-full opacity-40 shadow-[0_0_60px_rgba(251,191,36,0.5)] sm:h-28 sm:w-28"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #FEF9C3, #FCD34D 62%, rgba(251,191,36,0.05))',
        }}
      />
    );
  }

  if (mode === 'halloween') {
    return (
      <>
        <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-0 left-0 h-28 w-28 opacity-20">
          <path d="M0 0 L120 18 M0 0 L92 72 M0 0 L52 108 M0 0 L14 120" stroke="#7E22CE" strokeWidth="1" fill="none" />
          <path d="M26 4 Q22 20 5 26 M52 8 Q44 40 9 52 M80 13 Q66 64 13 80" stroke="#9333EA" strokeWidth="0.9" fill="none" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-0 right-0 h-28 w-28 -scale-x-100 opacity-20">
          <path d="M0 0 L120 18 M0 0 L92 72 M0 0 L52 108 M0 0 L14 120" stroke="#EA580C" strokeWidth="1" fill="none" />
          <path d="M26 4 Q22 20 5 26 M52 8 Q44 40 9 52 M80 13 Q66 64 13 80" stroke="#F97316" strokeWidth="0.9" fill="none" />
        </svg>
      </>
    );
  }

  if (mode === 'valentine') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 12% 14%, rgba(249, 168, 212, 0.2), transparent 34%), radial-gradient(circle at 88% 84%, rgba(253, 164, 175, 0.2), transparent 34%)',
        }}
      />
    );
  }

  return null;
}

export function HolidayBackground() {
  const { theme, setTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlRef = useRef<HTMLDivElement>(null);

  const [enabled, setEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(ENABLED_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  });

  const [selection, setSelection] = useState<HolidaySelection>(() => {
    const saved = localStorage.getItem(MODE_STORAGE_KEY) as HolidaySelection | null;
    return saved && HOLIDAY_OPTIONS.some((o) => o.id === saved) ? saved : 'auto';
  });

  const [panelOpen, setPanelOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!panelOpen) return;
    const onDown = (e: MouseEvent) => {
      if (controlRef.current && !controlRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [panelOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    localStorage.setItem(ENABLED_STORAGE_KEY, String(enabled));
  }, [enabled]);

  useEffect(() => {
    localStorage.setItem(MODE_STORAGE_KEY, selection);
  }, [selection]);

  const activeHoliday = useMemo<HolidayMode>(() => {
    if (!enabled) return 'default';
    if (selection !== 'auto') return selection;
    const themeHoliday = mapThemeToHoliday(theme);
    if (themeHoliday) return themeHoliday;
    return detectHolidayByDate();
  }, [enabled, selection, theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled || activeHoliday === 'default' || reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particleCount = width < 768 ? 26 : 36;
    const particles = createParticles(particleCount, width, height, activeHoliday);

    let rafId = 0;
    let tick = 0;

    const loop = () => {
      if (!document.hidden) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);

        for (const p of particles) {
          p.x += p.vx + Math.sin(tick * 0.015 + p.wobblePhase) * 0.28 * p.depth;
          p.y += p.vy;
          p.rotation += p.vr;

          if (p.vy > 0 && p.y > height + 24) {
            p.y = -20;
            p.x = Math.random() * width;
          } else if (p.vy < 0 && p.y < -24) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x > width + 24) p.x = -20;
          if (p.x < -24) p.x = width + 20;

          drawParticle(ctx, p, activeHoliday, tick);
        }
      }
      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [activeHoliday, enabled, reducedMotion]);

  const currentMeta =
    HOLIDAY_OPTIONS.find((o) => o.id === (selection === 'auto' ? activeHoliday : selection)) ??
    HOLIDAY_OPTIONS[0];

  return (
    <>
      {enabled && activeHoliday !== 'default' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40 }}
        >
          <HolidayDecorOverlays mode={activeHoliday} />
          {!reducedMotion && (
            <canvas ref={canvasRef} className="pointer-events-none block h-full w-full" />
          )}
        </div>
      )}

      {/* Nút điều khiển Hiệu ứng Lễ đặt gọn ngay phía trên nút Trợ lý AI ở góc dưới bên phải */}
      <div ref={controlRef} className="fixed right-5 bottom-22 z-40 flex flex-col items-end gap-2">
        {panelOpen && (
          <div className="w-64 space-y-2.5 rounded-2xl border border-sand-border bg-white/95 p-3 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-forest">
                <Sparkles className="h-3.5 w-3.5 text-crimson" />
                Hiệu ứng &amp; Nền Ngày lễ
              </span>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Đóng bảng hiệu ứng lễ"
                className="rounded-full p-1 text-sage hover:text-forest"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                enabled
                  ? 'border-health-safe-border bg-health-safe-bg text-health-safe'
                  : 'border-sand-border bg-cream text-sage'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {enabled ? 'Đang bật hiệu ứng' : 'Đã tắt hiệu ứng'}
              </span>
              <span>{enabled ? 'ON' : 'OFF'}</span>
            </button>

            <div className="space-y-1">
              <p className="text-[10px] font-extrabold tracking-wide text-sage uppercase">
                Chọn ngày lễ:
              </p>
              <div className="grid gap-1">
                {HOLIDAY_OPTIONS.map((opt) => {
                  const active = selection === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelection(opt.id);
                        setEnabled(opt.id !== 'default');
                        if (opt.themeId) {
                          setTheme(opt.themeId);
                        } else if (opt.id === 'default') {
                          setTheme('berry');
                        }
                      }}
                      className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold transition ${
                        active
                          ? 'bg-forest text-white'
                          : 'bg-cream/80 text-forest hover:bg-pop-mint/50'
                      }`}
                    >
                      <span aria-hidden="true">{opt.emoji}</span>
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setPanelOpen((v) => !v)}
          aria-expanded={panelOpen}
          title={`Hiệu ứng lễ: ${currentMeta.shortLabel}`}
          aria-label="Mở bảng bật tắt và chọn hiệu ứng ngày lễ"
          className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-forest bg-white/95 text-lg shadow-lg backdrop-blur transition hover:scale-105 hover:bg-cream"
        >
          <span aria-hidden="true">{enabled && activeHoliday !== 'default' ? currentMeta.emoji : '✨'}</span>
        </button>
      </div>
    </>
  );
}
