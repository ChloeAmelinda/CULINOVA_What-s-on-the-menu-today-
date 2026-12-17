import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTheme, type OlipopThemeId } from '../context/ThemeContext';

export type HolidayMode =
  | 'default'
  | 'christmas'
  | 'lunar-new-year'
  | 'valentine'
  | 'mid-autumn'
  | 'halloween';

const LUNAR_NEW_YEAR_DATES: Record<number, string> = {
  2025: '2025-01-29',
  2026: '2026-02-17',
  2027: '2027-02-06',
  2028: '2028-01-26',
  2029: '2029-02-13',
  2030: '2030-02-03',
};

const HOLIDAY_FX_STORAGE_KEY = 'culinova.holidayEffectsEnabled';
const HOLIDAY_FX_CHANGE_EVENT = 'culinova:holiday-fx-change';

function readHolidayFxEnabled(): boolean {
  try {
    const saved = localStorage.getItem(HOLIDAY_FX_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

function writeHolidayFxEnabled(next: boolean): void {
  try {
    localStorage.setItem(HOLIDAY_FX_STORAGE_KEY, String(next));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<boolean>(HOLIDAY_FX_CHANGE_EVENT, { detail: next }));
  }
}

/**
 * Hook đồng bộ trạng thái Bật/Tắt Hiệu ứng Lễ hội giữa ThemeSwitcher và HolidayBackground
 * mà không cần sửa ThemeContext.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useHolidayFxControl() {
  const [holidayFxEnabled, setState] = useState<boolean>(() => readHolidayFxEnabled());

  useEffect(() => {
    const onCustomChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setState(detail);
      } else {
        setState(readHolidayFxEnabled());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === HOLIDAY_FX_STORAGE_KEY) {
        setState(e.newValue === null ? true : e.newValue === 'true');
      }
    };
    window.addEventListener(HOLIDAY_FX_CHANGE_EVENT, onCustomChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(HOLIDAY_FX_CHANGE_EVENT, onCustomChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setHolidayFxEnabled = useCallback((next: boolean) => {
    setState(next);
    writeHolidayFxEnabled(next);
  }, []);

  const toggleHolidayFx = useCallback(() => {
    const next = !readHolidayFxEnabled();
    setState(next);
    writeHolidayFxEnabled(next);
  }, []);

  return { holidayFxEnabled, setHolidayFxEnabled, toggleHolidayFx };
}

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
    const depth = 0.6 + Math.random() * 0.7;
    const upward = mode === 'valentine' || mode === 'mid-autumn';
    const speedY =
      mode === 'christmas'
        ? (0.28 + Math.random() * 0.42) * depth
        : mode === 'lunar-new-year'
          ? (0.34 + Math.random() * 0.42) * depth
          : mode === 'valentine'
            ? -(0.24 + Math.random() * 0.34) * depth
            : mode === 'mid-autumn'
              ? -(0.16 + Math.random() * 0.24) * depth
              : (0.16 + Math.random() * 0.26) * depth;

    // Opacity dịu mắt 0.16–0.34 để làm nền tinh tế, không gây rối nội dung
    const alpha = 0.16 + Math.random() * 0.18;

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28 * depth,
      vy: upward ? -Math.abs(speedY) : Math.abs(speedY),
      depth,
      size:
        mode === 'mid-autumn'
          ? (idx % 4 === 0 ? 8.5 : 3) * depth
          : mode === 'valentine'
            ? (5 + Math.random() * 4.5) * depth
            : (3.8 + Math.random() * 4.4) * depth,
      alpha,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.014,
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
  ctx.globalAlpha = p.alpha;

  if (mode === 'christmas') {
    ctx.rotate(p.rotation);
    if (p.variant === 0) {
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = Math.max(1, p.size * 0.14);
      ctx.lineCap = 'round';
      drawSixBranchSnowflake(ctx, p.size * 0.9);
    } else {
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'lunar-new-year') {
    ctx.rotate(p.rotation);
    const tilt = 0.45 + 0.55 * Math.abs(Math.cos(tick * 0.025 + p.flipPhase));
    ctx.scale(1, tilt);
    const isPeach = p.variant !== 2;
    ctx.fillStyle = isPeach ? '#FDA4AF' : '#FDE047';
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 0.72);
    ctx.bezierCurveTo(p.size * 0.62, -p.size * 0.34, p.size * 0.52, p.size * 0.52, 0, p.size * 0.72);
    ctx.bezierCurveTo(-p.size * 0.52, p.size * 0.52, -p.size * 0.62, -p.size * 0.34, 0, -p.size * 0.72);
    ctx.fill();
  } else if (mode === 'valentine') {
    ctx.rotate(Math.sin(tick * 0.018 + p.wobblePhase) * 0.18);
    const s = p.size * 0.54;
    ctx.fillStyle = p.variant % 2 === 0 ? '#F9A8D4' : '#FDA4AF';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(s * 0.85, -s * 0.5, s * 1.35, s * 0.6, 0, s * 1.32);
    ctx.bezierCurveTo(-s * 1.35, s * 0.6, -s * 0.85, -s * 0.5, 0, s * 0.3);
    ctx.fill();
  } else if (mode === 'mid-autumn') {
    if (p.variant === 0) {
      const w = p.size * 0.68;
      const h = p.size * 0.9;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 3);
      ctx.fill();
    } else {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(tick * 0.03 + p.wobblePhase));
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.48, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'halloween') {
    if (p.variant === 0) {
      ctx.rotate(Math.sin(tick * 0.04 + p.wobblePhase) * 0.2);
      const s = p.size * 0.78;
      ctx.fillStyle = '#9333EA';
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.quadraticCurveTo(-s * 0.45, -s * 0.6, 0, -s * 0.1);
      ctx.quadraticCurveTo(s * 0.45, -s * 0.6, s, 0);
      ctx.quadraticCurveTo(s * 0.35, s * 0.18, 0, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.35, s * 0.18, -s, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = p.variant === 1 ? '#C084FC' : '#FB923C';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function HolidayAmbientAura({ mode }: { mode: HolidayMode }) {
  if (mode === 'christmas') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 12% 10%, rgba(186, 230, 253, 0.24), transparent 34%), radial-gradient(circle at 88% 12%, rgba(254, 243, 199, 0.2), transparent 34%)',
        }}
      />
    );
  }

  if (mode === 'lunar-new-year') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 0% 10%, rgba(251, 113, 133, 0.18), transparent 34%), radial-gradient(circle at 100% 10%, rgba(250, 204, 21, 0.18), transparent 34%)',
        }}
      />
    );
  }

  if (mode === 'mid-autumn') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 90% 14%, rgba(251, 191, 36, 0.22), transparent 28%), radial-gradient(circle at 12% 84%, rgba(129, 140, 248, 0.14), transparent 36%)',
        }}
      />
    );
  }

  if (mode === 'halloween') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 10% 14%, rgba(147, 51, 234, 0.16), transparent 34%), radial-gradient(circle at 90% 82%, rgba(234, 88, 12, 0.14), transparent 34%)',
        }}
      />
    );
  }

  if (mode === 'valentine') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-35"
        style={{
          background:
            'radial-gradient(circle at 12% 14%, rgba(249, 168, 212, 0.18), transparent 34%), radial-gradient(circle at 88% 84%, rgba(253, 164, 175, 0.18), transparent 34%)',
        }}
      />
    );
  }

  return null;
}

export function HolidayBackground() {
  const { theme } = useTheme();
  const { holidayFxEnabled } = useHolidayFxControl();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const activeHoliday = useMemo<HolidayMode>(() => {
    if (!holidayFxEnabled) return 'default';
    const themeHoliday = mapThemeToHoliday(theme);
    if (themeHoliday) return themeHoliday;
    return detectHolidayByDate();
  }, [holidayFxEnabled, theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !holidayFxEnabled || activeHoliday === 'default' || reducedMotion) return;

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

    // Mật độ tinh tế 12–16 hạt, không dùng shadowBlur để giữ mượt 60fps
    const particleCount = width < 768 ? 12 : 16;
    const particles = createParticles(particleCount, width, height, activeHoliday);

    let rafId = 0;
    let tick = 0;

    const loop = () => {
      if (!document.hidden) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);

        for (const p of particles) {
          p.x += p.vx + Math.sin(tick * 0.014 + p.wobblePhase) * 0.22 * p.depth;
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
  }, [activeHoliday, holidayFxEnabled, reducedMotion]);

  if (!holidayFxEnabled || activeHoliday === 'default') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <HolidayAmbientAura mode={activeHoliday} />
      {!reducedMotion && (
        <canvas ref={canvasRef} className="pointer-events-none block h-full w-full" />
      )}
    </div>
  );
}
