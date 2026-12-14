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

// Ngày mùng 1 Tết Nguyên Đán (YYYY-MM-DD) cho chu kỳ 2025-2030 để nhận diện chính xác hơn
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

  // Giáng Sinh: 15/12 - 26/12
  if (month === 12 && day >= 15 && day <= 26) return 'christmas';

  // Valentine: 10/02 - 15/02
  if (month === 2 && day >= 10 && day <= 15) return 'valentine';

  // Halloween: 25/10 - 01/11
  if ((month === 10 && day >= 25) || (month === 11 && day === 1)) return 'halloween';

  // Trung Thu: tháng 9
  if (month === 9) return 'mid-autumn';

  // Tết Nguyên Đán: đối chiếu bảng mùng 1 Tết (từ -5 ngày đến +8 ngày) hoặc rơi vào tháng 1-2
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
  size: number;
  alpha: number;
  rotation: number;
  vr: number;
  wobblePhase: number;
  variant: number;
}

function createParticles(count: number, width: number, height: number, mode: HolidayMode): Particle[] {
  return Array.from({ length: count }, (_, idx) => {
    const isUpward = mode === 'valentine';
    const baseVy =
      mode === 'christmas'
        ? 0.45 + Math.random() * 0.65
        : mode === 'lunar-new-year'
          ? 0.55 + Math.random() * 0.7
          : mode === 'valentine'
            ? -(0.35 + Math.random() * 0.5)
            : mode === 'halloween'
              ? 0.25 + Math.random() * 0.4
              : 0.1 + Math.random() * 0.2;

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: isUpward ? baseVy : Math.abs(baseVy),
      size:
        mode === 'mid-autumn'
          ? 2.2 + Math.random() * 2.8
          : mode === 'valentine'
            ? 6 + Math.random() * 6
            : 4 + Math.random() * 5.5,
      alpha: 0.42 + Math.random() * 0.35,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.025,
      wobblePhase: Math.random() * Math.PI * 2 + idx,
      variant: idx % 3,
    };
  });
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, mode: HolidayMode, tick: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);

  if (mode === 'christmas') {
    ctx.globalAlpha = p.alpha + 0.15;
    ctx.shadowColor = 'rgba(2, 132, 199, 0.45)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Chữ thập tinh thể tuyết nhỏ cho các hạt lớn
    if (p.variant === 0) {
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 1.1;
      const r = p.size * 0.78;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
    }
  } else if (mode === 'lunar-new-year') {
    ctx.globalAlpha = p.alpha + 0.1;
    const isPeach = p.variant !== 2; // Hoa đào hồng phấn & hoa mai vàng
    ctx.fillStyle = isPeach ? '#FDA4AF' : '#FACC15';
    ctx.shadowColor = isPeach ? 'rgba(244, 63, 94, 0.2)' : 'rgba(234, 179, 8, 0.25)';
    ctx.shadowBlur = 4;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -p.size * 0.48, p.size * 0.28, p.size * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = isPeach ? '#FEF08A' : '#F97316';
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (mode === 'valentine') {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.variant === 0 ? '#F9A8D4' : p.variant === 1 ? '#FDA4AF' : '#FBCFE8';
    ctx.shadowColor = 'rgba(219, 39, 119, 0.22)';
    ctx.shadowBlur = 5;
    const s = p.size * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(s * 0.85, -s * 0.45, s * 1.4, s * 0.65, 0, s * 1.35);
    ctx.bezierCurveTo(-s * 1.4, s * 0.65, -s * 0.85, -s * 0.45, 0, s * 0.35);
    ctx.fill();
  } else if (mode === 'mid-autumn') {
    const twinkle = 0.45 + 0.55 * Math.sin(tick * 0.04 + p.wobblePhase);
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = p.variant === 0 ? '#FDE047' : '#FBBF24';
    ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.lineTo(0, -p.size * 1.15);
      ctx.lineTo(p.size * 0.28, -p.size * 0.28);
    }
    ctx.closePath();
    ctx.fill();
  } else if (mode === 'halloween') {
    ctx.globalAlpha = p.alpha * 0.9;
    ctx.fillStyle = p.variant === 0 ? '#FB923C' : p.variant === 1 ? '#C084FC' : '#FDBA74';
    ctx.shadowColor = p.variant === 1 ? 'rgba(168, 85, 247, 0.35)' : 'rgba(234, 88, 12, 0.35)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function HolidayDecorOverlays({ mode, reducedMotion }: { mode: HolidayMode; reducedMotion: boolean }) {
  if (mode === 'christmas') {
    return (
      <>
        {/* Viền ánh sáng Noel ấm dịu trên cùng */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-20 opacity-75"
          style={{
            background:
              'linear-gradient(180deg, rgba(254, 240, 138, 0.34) 0%, rgba(186, 230, 253, 0.16) 55%, transparent 100%)',
          }}
        />
        {/* Dây đèn Giáng Sinh nhấp nháy nhẹ ở mép trên */}
        <div className="absolute inset-x-0 top-0 flex justify-around px-6 opacity-80" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-b-full shadow-sm ${!reducedMotion ? 'animate-pulse' : ''}`}
              style={{
                backgroundColor: i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#FCA5A5' : '#86EFAC',
                animationDelay: `${i * 180}ms`,
              }}
            />
          ))}
        </div>
        {/* Cây thông Noel SVG mảnh hoạt họa nhẹ ở góc dưới phải (cách lề trên nút AI) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 150"
          className={`absolute right-5 bottom-22 hidden h-28 w-24 opacity-45 sm:block ${
            !reducedMotion ? 'animate-[bounce_6s_ease-in-out_infinite]' : ''
          }`}
        >
          <polygon points="60,12 30,56 90,56" fill="#15803D" />
          <polygon points="60,36 22,88 98,88" fill="#166534" />
          <polygon points="60,64 14,122 106,122" fill="#14532D" />
          <rect x="52" y="122" width="16" height="22" rx="3" fill="#78350F" />
          <circle cx="60" cy="12" r="6" fill="#FDE047" />
          <circle cx="52" cy="70" r="3.5" fill="#FCA5A5" />
          <circle cx="72" cy="98" r="3.5" fill="#BAE6FD" />
          <circle cx="44" cy="108" r="3.5" fill="#FDE047" />
        </svg>
      </>
    );
  }

  if (mode === 'lunar-new-year') {
    return (
      <>
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 0% 0%, rgba(251, 113, 133, 0.16), transparent 42%), radial-gradient(circle at 100% 10%, rgba(250, 204, 21, 0.16), transparent 40%)',
          }}
        />
        <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-12 right-4 hidden h-24 w-24 opacity-40 sm:block">
          <line x1="60" y1="0" x2="60" y2="24" stroke="#B91C1C" strokeWidth="2" />
          <ellipse cx="60" cy="54" rx="22" ry="26" fill="#EF4444" />
          <ellipse cx="60" cy="54" rx="12" ry="26" fill="#F87171" opacity="0.65" />
          <rect x="48" y="24" width="24" height="6" rx="2" fill="#FACC15" />
          <rect x="48" y="78" width="24" height="6" rx="2" fill="#FACC15" />
          <line x1="56" y1="84" x2="54" y2="106" stroke="#FACC15" strokeWidth="2" />
          <line x1="64" y1="84" x2="66" y2="106" stroke="#FACC15" strokeWidth="2" />
        </svg>
      </>
    );
  }

  if (mode === 'mid-autumn') {
    return (
      <>
        {/* Trăng tròn mờ dịu góc phải trên */}
        <div
          aria-hidden="true"
          className="absolute top-14 right-8 h-24 w-24 rounded-full opacity-45 shadow-[0_0_50px_rgba(251,191,36,0.45)] sm:h-28 sm:w-28"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FEF9C3, #FCD34D 65%, rgba(251,191,36,0.15))',
          }}
        />
        {/* Lồng đèn nhỏ góc trên trái */}
        <svg aria-hidden="true" viewBox="0 0 80 110" className="absolute top-14 left-6 hidden h-20 w-16 opacity-45 sm:block">
          <line x1="40" y1="0" x2="40" y2="20" stroke="#B45309" strokeWidth="2" />
          <polygon points="40,20 18,46 28,74 52,74 62,46" fill="#F59E0B" />
          <line x1="40" y1="74" x2="40" y2="96" stroke="#D97706" strokeWidth="2" />
        </svg>
      </>
    );
  }

  if (mode === 'halloween') {
    return (
      <>
        {/* Mạng nhện mảnh trang trí góc trên trái & phải */}
        <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-0 left-0 h-28 w-28 opacity-25">
          <path d="M0 0 L120 20 M0 0 L95 75 M0 0 L55 110 M0 0 L15 120" stroke="#7E22CE" strokeWidth="1.2" fill="none" />
          <path d="M28 5 Q24 22 6 28 M56 10 Q48 44 10 56 M86 15 Q72 68 14 86" stroke="#9333EA" strokeWidth="1" fill="none" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 120 120" className="absolute top-0 right-0 h-28 w-28 -scale-x-100 opacity-25">
          <path d="M0 0 L120 20 M0 0 L95 75 M0 0 L55 110 M0 0 L15 120" stroke="#EA580C" strokeWidth="1.2" fill="none" />
          <path d="M28 5 Q24 22 6 28 M56 10 Q48 44 10 56 M86 15 Q72 68 14 86" stroke="#F97316" strokeWidth="1" fill="none" />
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
            'radial-gradient(circle at 12% 18%, rgba(249, 168, 212, 0.22), transparent 36%), radial-gradient(circle at 88% 82%, rgba(253, 164, 175, 0.22), transparent 36%)',
        }}
      />
    );
  }

  return null;
}

export function HolidayBackground() {
  const { theme, setTheme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  // Nếu người dùng tự chọn ngày lễ ở bảng điều khiển thì dùng ngay; nếu để 'auto' thì ưu tiên theme lễ đang bật hoặc nhận diện ngày thực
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
          p.x += p.vx + Math.sin(tick * 0.018 + p.wobblePhase) * 0.25;
          p.y += p.vy;
          p.rotation += p.vr;

          if (p.vy > 0 && p.y > height + 20) {
            p.y = -18;
            p.x = Math.random() * width;
          } else if (p.vy < 0 && p.y < -20) {
            p.y = height + 18;
            p.x = Math.random() * width;
          }
          if (p.x > width + 20) p.x = -16;
          if (p.x < -20) p.x = width + 16;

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
      {/* Lớp phủ hiệu ứng nền lễ hội: pointer-events-none, fixed inset-0 z-40 */}
      {enabled && activeHoliday !== 'default' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
          style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 40 }}
        >
          <HolidayDecorOverlays mode={activeHoliday} reducedMotion={reducedMotion} />
          {!reducedMotion && (
            <canvas
              ref={canvasRef}
              className="pointer-events-none block h-full w-full"
            />
          )}
        </div>
      )}

      {/* Nút điều khiển nhỏ gọn góc dưới trái (không đụng FloatingAiButton bên phải) */}
      <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2">
        {panelOpen && (
          <div className="w-64 space-y-2.5 rounded-2xl border border-sand-border bg-white/95 p-3 shadow-xl backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-forest">
                <Sparkles className="h-3.5 w-3.5 text-crimson" />
                Hiệu ứng Ngày lễ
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
                Chuyển thử nhanh:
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
          title="Bật/Tắt & Chuyển thử hiệu ứng ngày lễ"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-sand-border bg-white/95 px-3.5 text-xs font-extrabold text-forest shadow-md backdrop-blur transition hover:scale-105 hover:border-forest"
        >
          <span aria-hidden="true">{enabled && activeHoliday !== 'default' ? currentMeta.emoji : '✨'}</span>
          <span className="hidden sm:inline">
            {enabled && activeHoliday !== 'default' ? currentMeta.shortLabel : 'Hiệu ứng lễ'}
          </span>
        </button>
      </div>
    </>
  );
}
