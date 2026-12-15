import type { OlipopThemeId } from '../../context/ThemeContext';

export interface HeroBoxPalette {
  stripeA: string;
  stripeB: string;
  rimColor: string;
  ribbonColor: string;
  bowBorder: string;
  hillColor: string;
  stickerStroke: string;
  stickerText: string;
  stickerLine1: string;
  stickerLine2: string;
  stampBg: string;
  stampText: string;
}

export function getHeroBoxPalette(theme: OlipopThemeId): HeroBoxPalette {
  switch (theme) {
    case 'christmas':
      return {
        stripeA: '#DC2626',
        stripeB: '#B91C1C',
        rimColor: '#FCA5A5',
        ribbonColor: '#15803D',
        bowBorder: '#14532D',
        hillColor: '#F0F9FF',
        stickerStroke: '#FEF08A',
        stickerText: '#14532D',
        stickerLine1: 'Giáng Sinh vui',
        stickerLine2: 'Ăn ngon chuẩn vị',
        stampBg: '#15803D',
        stampText: 'MERRY XMAS',
      };
    case 'halloween':
      return {
        stripeA: '#EA580C',
        stripeB: '#C2410C',
        rimColor: '#FDBA74',
        ribbonColor: '#6D28D9',
        bowBorder: '#4C1D95',
        hillColor: '#3B0764',
        stickerStroke: '#FDE047',
        stickerText: '#2E1065',
        stickerLine1: 'Trick or Treat',
        stickerLine2: 'Món ngon kỳ bí',
        stampBg: '#7E22CE',
        stampText: 'HALLOWEEN',
      };
    case 'lunar-new-year':
      return {
        stripeA: '#DC2626',
        stripeB: '#991B1B',
        rimColor: '#FDE047',
        ribbonColor: '#FACC15',
        bowBorder: '#CA8A04',
        hillColor: '#FEF3C7',
        stickerStroke: '#FEF08A',
        stickerText: '#7F1D1D',
        stickerLine1: 'Khai xuân rực rỡ',
        stickerLine2: 'Mâm cơm sum vầy',
        stampBg: '#CA8A04',
        stampText: 'TẾT ĐOÀN VIÊN',
      };
    case 'mid-autumn':
      return {
        stripeA: '#4338CA',
        stripeB: '#312E81',
        rimColor: '#FDE68A',
        ribbonColor: '#F59E0B',
        bowBorder: '#B45309',
        hillColor: '#E0E7FF',
        stickerStroke: '#FDE68A',
        stickerText: '#1E1B4B',
        stickerLine1: 'Trăng rằm sáng',
        stickerLine2: 'Vị ngon đoàn viên',
        stampBg: '#D97706',
        stampText: 'TRUNG THU',
      };
    case 'valentine':
      return {
        stripeA: '#EC4899',
        stripeB: '#DB2777',
        rimColor: '#FBCFE8',
        ribbonColor: '#FDE68A',
        bowBorder: '#D97706',
        hillColor: '#FCE7F3',
        stickerStroke: '#FBCFE8',
        stickerText: '#831843',
        stickerLine1: 'Ngọt ngào đôi lứa',
        stickerLine2: 'Ăn ngon đúng gu',
        stampBg: '#BE185D',
        stampText: 'SWEET LOVE',
      };
    default:
      return {
        stripeA: '#FF6B9D',
        stripeB: '#EE4480',
        rimColor: '#FF99BC',
        ribbonColor: '#22A538',
        bowBorder: '#15803D',
        hillColor: '#FADEE7',
        stickerStroke: '#A6EC62',
        stickerText: '#14433D',
        stickerLine1: 'Ngon đúng gu',
        stickerLine2: 'Chuẩn túi tiền',
        stampBg: '#189A3F',
        stampText: 'LỌC DỊ ỨNG 100%',
      };
  }
}

export function HolidayHeroCharacters({ theme }: { theme: OlipopThemeId }) {
  if (theme === 'christmas') {
    return (
      <>
        {/* Ông già Noel (Santa Claus) Pop-Art đáng yêu bên trái hộp quà */}
        <svg
          aria-hidden="true"
          viewBox="0 0 140 160"
          className="pointer-events-none absolute bottom-10 left-2 z-20 h-32 w-28 drop-shadow-xl sm:left-6 sm:h-40 sm:w-36"
        >
          {/* Thân áo đỏ & thắt lưng */}
          <path d="M30 156 C30 112 110 112 110 156 Z" fill="#DC2626" stroke="#FFFFFF" strokeWidth="3" />
          <rect x="33" y="132" width="74" height="12" rx="4" fill="#1F2937" />
          <rect x="60" y="130" width="20" height="16" rx="3" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
          {/* Mặt & Râu trắng xốp */}
          <circle cx="70" cy="84" r="28" fill="#FED7AA" stroke="#7C2D12" strokeWidth="2" />
          <path d="M40 90 C36 126 104 126 100 90 C92 100 48 100 40 90 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M52 94 Q70 105 88 94 Q78 86 70 91 Q62 86 52 94 Z" fill="#FFFFFF" />
          {/* Mắt & Mũi đỏ */}
          <circle cx="59" cy="79" r="3.2" fill="#1E293B" />
          <circle cx="81" cy="79" r="3.2" fill="#1E293B" />
          <circle cx="70" cy="87" r="5" fill="#EF4444" />
          <circle cx="51" cy="87" r="4.5" fill="#FCA5A5" opacity="0.65" />
          <circle cx="89" cy="87" r="4.5" fill="#FCA5A5" opacity="0.65" />
          {/* Mũ ông già Noel */}
          <path d="M40 66 C45 26 92 20 114 48 L96 66 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
          <rect x="36" y="58" width="68" height="13" rx="6.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="116" cy="50" r="9" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
        </svg>

        {/* Cây thông Noel có sao vàng & quả châu bên phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 150 200"
          className="pointer-events-none absolute right-2 bottom-10 z-20 h-40 w-30 drop-shadow-xl sm:right-6 sm:h-48 sm:w-36"
        >
          <rect x="64" y="160" width="22" height="32" rx="4" fill="#78350F" />
          <polygon points="75,26 36,82 114,82" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="75,58 24,122 126,122" fill="#15803D" stroke="#14532D" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="75,92 12,164 138,164" fill="#166534" stroke="#14532D" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Dây kim tuyến */}
          <path d="M46 76 Q75 90 104 76" stroke="#FDE047" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M32 116 Q75 134 118 116" stroke="#FDE047" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          {/* Quả châu trang trí */}
          <circle cx="62" cy="64" r="5" fill="#EF4444" />
          <circle cx="88" cy="102" r="5.5" fill="#38BDF8" />
          <circle cx="52" cy="138" r="6" fill="#F472B6" />
          <circle cx="98" cy="144" r="5.5" fill="#FACC15" />
          {/* Ngôi sao đỉnh cây thông */}
          <polygon
            points="75,4 80,17 94,17 83,25 87,38 75,30 63,38 67,25 56,17 70,17"
            fill="#FDE047"
            stroke="#CA8A04"
            strokeWidth="2"
          />
        </svg>
      </>
    );
  }

  if (theme === 'halloween') {
    return (
      <>
        {/* Đàn dơi bay trên bầu trời đêm Halloween */}
        <svg aria-hidden="true" viewBox="0 0 120 50" className="pointer-events-none absolute top-10 left-8 z-10 h-11 w-24 opacity-90">
          <path d="M10 28 Q26 8 42 22 Q48 14 52 22 Q68 8 84 28 Q66 24 58 34 Q48 26 38 34 Q28 24 10 28 Z" fill="#1E103C" stroke="#C084FC" strokeWidth="1.5" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 120 50" className="pointer-events-none absolute top-20 right-10 z-10 h-9 w-20 rotate-12 opacity-85">
          <path d="M10 28 Q26 8 42 22 Q48 14 52 22 Q68 8 84 28 Q66 24 58 34 Q48 26 38 34 Q28 24 10 28 Z" fill="#1E103C" stroke="#FB923C" strokeWidth="1.5" />
        </svg>

        {/* Bộ xương / Đầu lâu Pop-Art đáng yêu bên trái */}
        <svg
          aria-hidden="true"
          viewBox="0 0 140 170"
          className="pointer-events-none absolute bottom-10 left-2 z-20 h-36 w-28 drop-shadow-xl sm:left-5 sm:h-44 sm:w-36"
        >
          {/* Khung xương sườn nhỏ */}
          <line x1="70" y1="100" x2="70" y2="154" stroke="#F8FAFC" strokeWidth="7" strokeLinecap="round" />
          <path d="M44 114 Q70 122 96 114" stroke="#F8FAFC" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M48 130 Q70 138 92 130" stroke="#F8FAFC" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M54 146 Q70 152 86 146" stroke="#F8FAFC" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          {/* Cánh tay xương vẫy */}
          <path d="M42 114 L22 94 L16 74" stroke="#F8FAFC" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {/* Đầu lâu tròn thân thiện */}
          <path d="M36 62 C36 30 104 30 104 62 C104 78 94 86 90 92 L90 102 L50 102 L50 92 C46 86 36 78 36 62 Z" fill="#FFFFFF" stroke="#1E103C" strokeWidth="3" />
          <circle cx="56" cy="64" r="9" fill="#1E103C" />
          <circle cx="84" cy="64" r="9" fill="#1E103C" />
          <circle cx="58" cy="62" r="3" fill="#C084FC" />
          <circle cx="86" cy="62" r="3" fill="#C084FC" />
          <polygon points="70,73 65,83 75,83" fill="#1E103C" />
          <line x1="58" y1="94" x2="58" y2="102" stroke="#1E103C" strokeWidth="2.5" />
          <line x1="70" y1="94" x2="70" y2="102" stroke="#1E103C" strokeWidth="2.5" />
          <line x1="82" y1="94" x2="82" y2="102" stroke="#1E103C" strokeWidth="2.5" />
        </svg>

        {/* Bí ngô Jack-o'-lantern phát sáng bên phải */}
        <svg
          aria-hidden="true"
          viewBox="0 0 150 140"
          className="pointer-events-none absolute right-2 bottom-10 z-20 h-32 w-32 drop-shadow-xl sm:right-5 sm:h-38 sm:w-38"
        >
          <path d="M72 32 Q76 12 92 14 Q86 24 82 34 Z" fill="#15803D" stroke="#14532D" strokeWidth="2" />
          <ellipse cx="44" cy="82" rx="28" ry="42" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" />
          <ellipse cx="106" cy="82" rx="28" ry="42" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" />
          <ellipse cx="75" cy="82" rx="34" ry="46" fill="#F97316" stroke="#7C2D12" strokeWidth="2.5" />
          {/* Mắt & Miệng phát sáng vàng */}
          <polygon points="50,74 62,62 68,78" fill="#FEF08A" />
          <polygon points="100,74 88,62 82,78" fill="#FEF08A" />
          <path d="M46 92 Q75 116 104 92 L96 104 L88 98 L75 108 L62 98 L54 104 Z" fill="#FEF08A" />
        </svg>
      </>
    );
  }

  if (theme === 'lunar-new-year') {
    return (
      <>
        {/* Đèn lồng đỏ Tết bên trái */}
        <svg aria-hidden="true" viewBox="0 0 110 170" className="pointer-events-none absolute top-10 left-4 z-20 h-32 w-22 drop-shadow-lg sm:left-8 sm:h-40 sm:w-26">
          <line x1="55" y1="0" x2="55" y2="26" stroke="#FACC15" strokeWidth="3" />
          <rect x="40" y="24" width="30" height="8" rx="3" fill="#FACC15" />
          <ellipse cx="55" cy="68" rx="34" ry="38" fill="#EF4444" stroke="#FACC15" strokeWidth="3" />
          <ellipse cx="55" cy="68" rx="18" ry="38" fill="#DC2626" stroke="#FDE047" strokeWidth="1.5" />
          <rect x="40" y="104" width="30" height="8" rx="3" fill="#FACC15" />
          <line x1="48" y1="112" x2="44" y2="148" stroke="#FACC15" strokeWidth="2.5" />
          <line x1="55" y1="112" x2="55" y2="154" stroke="#FACC15" strokeWidth="2.5" />
          <line x1="62" y1="112" x2="66" y2="148" stroke="#FACC15" strokeWidth="2.5" />
        </svg>
        {/* Bao lì xì vàng đỏ & Hoa mai bên phải */}
        <svg aria-hidden="true" viewBox="0 0 130 150" className="pointer-events-none absolute right-3 bottom-12 z-20 h-32 w-28 rotate-6 drop-shadow-xl sm:right-6 sm:h-38 sm:w-32">
          <rect x="24" y="20" width="82" height="114" rx="12" fill="#DC2626" stroke="#FACC15" strokeWidth="3.5" />
          <path d="M24 38 Q65 72 106 38" fill="#B91C1C" stroke="#FACC15" strokeWidth="2.5" />
          <circle cx="65" cy="70" r="18" fill="#FACC15" stroke="#991B1B" strokeWidth="2" />
          <text x="65" y="76" textAnchor="middle" fill="#991B1B" fontSize="16" fontWeight="900">TẾT</text>
        </svg>
      </>
    );
  }

  if (theme === 'mid-autumn') {
    return (
      <>
        {/* Mặt trăng tròn phát sáng góc trên trái */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-10 left-8 z-10 h-24 w-24 rounded-full shadow-[0_0_55px_rgba(253,224,71,0.75)] sm:h-28 sm:w-28"
          style={{ background: 'radial-gradient(circle at 35% 35%, #FEF9C3, #FACC15)' }}
        />
        {/* Đèn ông sao Trung Thu bên phải */}
        <svg aria-hidden="true" viewBox="0 0 140 140" className="pointer-events-none absolute right-3 bottom-14 z-20 h-32 w-32 rotate-12 drop-shadow-xl sm:right-6 sm:h-36 sm:w-36">
          <circle cx="70" cy="70" r="56" fill="none" stroke="#FDE047" strokeWidth="3" />
          <polygon
            points="70,12 85,50 126,52 93,76 105,116 70,92 35,116 47,76 14,52 55,50"
            fill="#EF4444"
            stroke="#FACC15"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="70" r="10" fill="#FEF08A" />
        </svg>
      </>
    );
  }

  if (theme === 'valentine') {
    return (
      <>
        <svg aria-hidden="true" viewBox="0 0 120 120" className="pointer-events-none absolute bottom-14 left-4 z-20 h-26 w-26 -rotate-12 drop-shadow-xl sm:left-8 sm:h-32 sm:w-32">
          <path d="M60 100 C20 72 10 46 28 28 C42 14 56 26 60 36 C64 26 78 14 92 28 C110 46 100 72 60 100 Z" fill="#F472B6" stroke="#FFFFFF" strokeWidth="4" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 120 120" className="pointer-events-none absolute top-14 right-6 z-20 h-22 w-22 rotate-12 drop-shadow-xl sm:right-10 sm:h-26 sm:w-26">
          <path d="M60 100 C20 72 10 46 28 28 C42 14 56 26 60 36 C64 26 78 14 92 28 C110 46 100 72 60 100 Z" fill="#FB7185" stroke="#FEF08A" strokeWidth="4" />
        </svg>
      </>
    );
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 bottom-16 h-20 w-20 rotate-45 bg-[#00614C] opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 bottom-18 h-24 w-24 rotate-45 bg-[#00614C] opacity-90"
      />
    </>
  );
}

