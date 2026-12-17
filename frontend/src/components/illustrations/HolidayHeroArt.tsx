import type { OlipopThemeId } from '../../context/ThemeContext';

export interface HeroEditorialPalette {
  stampBg: string;
  glowColor: string;
  strokeTint: string;
  holidayBadge: {
    emoji: string;
    label: string;
    bg: string;
    ink: string;
  } | null;
}

export function getHeroEditorialPalette(theme: OlipopThemeId): HeroEditorialPalette {
  switch (theme) {
    case 'christmas':
      return {
        stampBg: '#15803D',
        glowColor: 'rgba(253, 224, 71, 0.24)',
        strokeTint: 'rgba(254, 240, 138, 0.36)',
        holidayBadge: {
          emoji: '🎄',
          label: 'Mùa lễ Giáng Sinh',
          bg: '#FEF08A',
          ink: '#14532D',
        },
      };
    case 'halloween':
      return {
        stampBg: '#7E22CE',
        glowColor: 'rgba(251, 146, 60, 0.26)',
        strokeTint: 'rgba(253, 186, 116, 0.34)',
        holidayBadge: {
          emoji: '🎃',
          label: 'Thực đơn Đêm Bí Ngô',
          bg: '#FDBA74',
          ink: '#2E1065',
        },
      };
    case 'lunar-new-year':
      return {
        stampBg: '#B45309',
        glowColor: 'rgba(250, 204, 21, 0.26)',
        strokeTint: 'rgba(254, 240, 138, 0.38)',
        holidayBadge: {
          emoji: '🧧',
          label: 'Tết Đoàn Viên',
          bg: '#FEF08A',
          ink: '#7F1D1D',
        },
      };
    case 'mid-autumn':
      return {
        stampBg: '#D97706',
        glowColor: 'rgba(251, 191, 36, 0.28)',
        strokeTint: 'rgba(253, 230, 138, 0.38)',
        holidayBadge: {
          emoji: '🏮',
          label: 'Đêm Rằm Trung Thu',
          bg: '#FDE68A',
          ink: '#1E1B4B',
        },
      };
    case 'valentine':
      return {
        stampBg: '#BE185D',
        glowColor: 'rgba(244, 114, 182, 0.28)',
        strokeTint: 'rgba(251, 207, 232, 0.38)',
        holidayBadge: {
          emoji: '💘',
          label: 'Bữa tối Valentine',
          bg: '#FBCFE8',
          ink: '#500724',
        },
      };
    default:
      return {
        stampBg: '#007B66',
        glowColor: 'rgba(166, 236, 98, 0.22)',
        strokeTint: 'rgba(255, 255, 255, 0.26)',
        holidayBadge: null,
      };
  }
}

/**
 * Họa tiết vector mảnh tinh tế cho cột phải Hero (tối đa 1–2 điểm nhấn nhẹ, không gây rối mắt).
 */
export function HolidayHeroAccent({ theme }: { theme: OlipopThemeId }) {
  const palette = getHeroEditorialPalette(theme);

  if (theme === 'christmas') {
    return (
      <>
        {/* Bông tuyết hình học nét mảnh góc trên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          fill="none"
          className="pointer-events-none absolute top-7 left-7 h-16 w-16 opacity-80"
        >
          <g stroke={palette.strokeTint} strokeWidth="1.6" strokeLinecap="round">
            <line x1="40" y1="8" x2="40" y2="72" />
            <line x1="8" y1="40" x2="72" y2="40" />
            <line x1="17" y1="17" x2="63" y2="63" />
            <line x1="63" y1="17" x2="17" y2="63" />
            <polyline points="34,15 40,21 46,15" />
            <polyline points="34,65 40,59 46,65" />
            <polyline points="15,34 21,40 15,46" />
            <polyline points="65,34 59,40 65,46" />
          </g>
        </svg>
        {/* Ngôi sao 4 cánh tối giản góc dưới phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          fill="none"
          className="pointer-events-none absolute right-8 bottom-14 h-12 w-12 opacity-75"
        >
          <path
            d="M32 4C34.5 22 42 29.5 60 32C42 34.5 34.5 42 32 60C29.5 42 22 34.5 4 32C22 29.5 29.5 22 32 4Z"
            stroke={palette.strokeTint}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      </>
    );
  }

  if (theme === 'halloween') {
    return (
      <>
        {/* Trăng lưỡi liềm nét mảnh góc trên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          fill="none"
          className="pointer-events-none absolute top-8 left-8 h-16 w-16 opacity-80"
        >
          <path
            d="M48 14A26 26 0 1 0 66 52A20 20 0 1 1 48 14Z"
            stroke={palette.strokeTint}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
        {/* Tia sao 4 cánh mảnh góc phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          fill="none"
          className="pointer-events-none absolute right-9 bottom-16 h-11 w-11 opacity-75"
        >
          <path
            d="M32 6L36 28L58 32L36 36L32 58L28 36L6 32L28 28L32 6Z"
            stroke={palette.strokeTint}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </>
    );
  }

  if (theme === 'lunar-new-year') {
    return (
      <>
        {/* Hoa mai 5 cánh nét mảnh góc trên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 84 84"
          fill="none"
          className="pointer-events-none absolute top-7 left-7 h-16 w-16 opacity-85"
        >
          <g stroke={palette.strokeTint} strokeWidth="1.6">
            <circle cx="42" cy="24" r="10" />
            <circle cx="59" cy="36" r="10" />
            <circle cx="52" cy="56" r="10" />
            <circle cx="32" cy="56" r="10" />
            <circle cx="25" cy="36" r="10" />
            <circle cx="42" cy="42" r="5" fill={palette.strokeTint} />
          </g>
        </svg>
        {/* Vòng tròn đồng tâm tối giản góc phải dưới */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          fill="none"
          className="pointer-events-none absolute right-6 bottom-12 h-16 w-16 opacity-65"
        >
          <circle cx="40" cy="40" r="30" stroke={palette.strokeTint} strokeWidth="1.5" strokeDasharray="5 5" />
          <circle cx="40" cy="40" r="18" stroke={palette.strokeTint} strokeWidth="1.2" />
        </svg>
      </>
    );
  }

  if (theme === 'mid-autumn') {
    return (
      <>
        {/* Vầng trăng tròn thanh lịch góc trên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 96 96"
          fill="none"
          className="pointer-events-none absolute top-6 left-7 h-20 w-20 opacity-85"
        >
          <circle cx="48" cy="48" r="34" stroke={palette.strokeTint} strokeWidth="1.5" strokeDasharray="4 6" />
          <circle cx="48" cy="48" r="22" fill="rgba(253, 230, 138, 0.16)" stroke={palette.strokeTint} strokeWidth="1.6" />
        </svg>
        {/* Sao 8 cánh lồng đèn nét mảnh góc dưới phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          fill="none"
          className="pointer-events-none absolute right-8 bottom-14 h-12 w-12 opacity-75"
        >
          <polygon
            points="32,6 38,24 58,24 42,35 48,54 32,42 16,54 22,35 6,24 26,24"
            stroke={palette.strokeTint}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </>
    );
  }

  if (theme === 'valentine') {
    return (
      <>
        {/* Đường trái tim mảnh góc trên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 80"
          fill="none"
          className="pointer-events-none absolute top-7 left-7 h-15 w-15 opacity-80"
        >
          <path
            d="M40 65C17 48 11 33 21 22C29 14 37 20 40 27C43 20 51 14 59 22C69 33 63 48 40 65Z"
            stroke={palette.strokeTint}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
        {/* Tia sáng 4 cánh tối giản góc phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 64"
          fill="none"
          className="pointer-events-none absolute right-8 bottom-14 h-11 w-11 opacity-75"
        >
          <path
            d="M32 6C34 22 42 30 58 32C42 34 34 42 32 58C30 42 22 34 6 32C22 30 30 22 32 6Z"
            stroke={palette.strokeTint}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </>
    );
  }

  return (
    <>
      {/* Họa tiết đường tròn & ngôi sao editorial nét mảnh cho 4 bảng màu Olipop */}
      <svg
        aria-hidden="true"
        viewBox="0 0 110 110"
        fill="none"
        className="pointer-events-none absolute top-6 left-6 h-22 w-22 opacity-70"
      >
        <circle cx="55" cy="55" r="44" stroke={palette.strokeTint} strokeWidth="1.3" strokeDasharray="5 6" />
        <path
          d="M55 24C57 42 68 53 86 55C68 57 57 68 55 86C53 68 42 57 24 55C42 53 53 42 55 24Z"
          stroke={palette.strokeTint}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 80 80"
        fill="none"
        className="pointer-events-none absolute right-6 bottom-12 h-16 w-16 opacity-60"
      >
        <circle cx="40" cy="40" r="28" stroke={palette.strokeTint} strokeWidth="1.3" />
        <circle cx="40" cy="40" r="14" stroke={palette.strokeTint} strokeWidth="1.2" strokeDasharray="3 4" />
      </svg>
    </>
  );
}
