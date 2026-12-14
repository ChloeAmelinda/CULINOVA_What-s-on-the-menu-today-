import type { CSSProperties } from 'react';

export interface WaveDividerProps {
  fill?: string;
  flip?: boolean;
  className?: string;
}

/**
 * Dải sóng lượn liền mạch phong cách Olipop để chuyển cảnh giữa Hero và các Section.
 */
export function WaveDivider({
  fill = 'currentColor',
  flip = false,
  className = '',
}: WaveDividerProps) {
  const style: CSSProperties | undefined = flip
    ? { transform: 'scaleY(-1)' }
    : undefined;

  return (
    <svg
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={style}
      className={`block w-full select-none pointer-events-none ${className}`.trim()}
    >
      <path
        fill={fill}
        d="M0,45 C80,85 160,85 240,45 C320,5 400,5 480,45 C560,85 640,85 720,45 C800,5 880,5 960,45 C1040,85 1120,85 1200,45 C1280,5 1360,5 1440,45 L1440,90 L0,90 Z"
      />
    </svg>
  );
}

export interface HeroCulinaryShowcaseProps {
  className?: string;
}

/**
 * Minh họa Pop-Art trung tâm cho Hero của Culinova:
 * Tô phở Việt Nam đầy đặn cùng đũa, lát chanh, lá thơm và ly trà sữa matcha sủi bọt
 * đặt cạnh nhau trên đĩa tròn Warm Cream (#FFF9F2), nét viền #14433D đậm chất editorial.
 */
export function HeroCulinaryShowcase({
  className = '',
}: HeroCulinaryShowcaseProps) {
  return (
    <svg
      viewBox="0 0 360 360"
      role="img"
      aria-label="Minh họa pop-art tô phở Việt Nam và ly trà sữa matcha sủi bọt trên đĩa kem ấm"
      className={`block select-none ${className}`.trim()}
    >
      {/* Hào quang chấm pop-art nhẹ phía sau */}
      <g aria-hidden="true" opacity="0.22">
        <circle cx="180" cy="184" r="142" fill="var(--bg-cream, #FFF9F2)" />
      </g>

      {/* Bóng đổ cứng kiểu sticker editorial dưới đĩa */}
      <ellipse cx="184" cy="260" rx="146" ry="60" fill="#14433D" />

      {/* Đĩa/đế tròn Warm Cream */}
      <ellipse
        cx="180"
        cy="250"
        rx="146"
        ry="60"
        fill="#FFF9F2"
        stroke="#14433D"
        strokeWidth="4"
      />
      <ellipse
        cx="180"
        cy="248"
        rx="124"
        ry="46"
        fill="none"
        stroke="var(--hero-accent-1, #FF6B9D)"
        strokeWidth="3"
        strokeDasharray="10 8"
        strokeLinecap="round"
      />

      {/* =====================================================================
          LY TRÀ SỮA MATCHA SỦI BỌT (Bên phải, đứng lùi nhẹ tạo chiều sâu)
          ===================================================================== */}
      <g>
        {/* Bóng đổ trên đĩa */}
        <ellipse
          cx="263"
          cy="252"
          rx="40"
          ry="11"
          fill="#14433D"
          opacity="0.16"
        />

        {/* Ống hút sọc Candy Pink */}
        <g>
          <path
            d="M262,126 L292,54 C294,49 301,51 304,55 C307,59 305,64 303,68 L276,128 Z"
            fill="#FFF9F2"
            stroke="#14433D"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Sọc chéo trên ống hút */}
          <path
            d="M286,70 L299,74 M279,86 L292,90 M272,102 L285,106"
            stroke="var(--hero-accent-1, #FF6B9D)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>

        {/* Thân ly chính */}
        <path
          d="M220,126 L300,126 L290,236 C289,246 276,252 260,252 C244,252 231,246 230,236 Z"
          fill="var(--cta-bg, #A6EC62)"
          stroke="#14433D"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Lớp trà matcha đậm lượn sóng ở nửa dưới ly */}
        <path
          d="M226,184 C242,175 256,192 272,182 C282,176 289,180 294,185 L290,236 C289,246 276,252 260,252 C244,252 231,246 230,236 Z"
          fill="var(--color-box-green, #22A538)"
          opacity="0.45"
        />

        {/* Đường viền nhấn sáng bên trái thân ly */}
        <path
          d="M231,146 L237,224"
          stroke="#FFF9F2"
          strokeWidth="4"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Đá viên tinh nghịch */}
        <rect
          x="239"
          y="145"
          width="18"
          height="18"
          rx="4"
          transform="rotate(-14 248 154)"
          fill="#FFF9F2"
          fillOpacity="0.65"
          stroke="#14433D"
          strokeWidth="2.5"
        />
        <rect
          x="265"
          y="150"
          width="16"
          height="16"
          rx="4"
          transform="rotate(16 273 158)"
          fill="#FFF9F2"
          fillOpacity="0.65"
          stroke="#14433D"
          strokeWidth="2.5"
        />

        {/* Trân châu dưới đáy ly */}
        <g fill="#4E0720" stroke="#14433D" strokeWidth="2">
          <circle cx="243" cy="237" r="6" />
          <circle cx="256" cy="240" r="6.5" />
          <circle cx="270" cy="239" r="6" />
          <circle cx="280" cy="233" r="5.5" />
          <circle cx="250" cy="227" r="5.5" />
          <circle cx="264" cy="228" r="5.5" />
        </g>
        {/* Điểm sáng trên hạt trân châu */}
        <g fill="#FFF9F2">
          <circle cx="241" cy="235" r="1.6" />
          <circle cx="254" cy="238" r="1.8" />
          <circle cx="268" cy="237" r="1.6" />
          <circle cx="278" cy="231" r="1.4" />
        </g>

        {/* Bọt khí sủi bên trong ly */}
        <g fill="#FFF9F2" stroke="#14433D" strokeWidth="2">
          <circle cx="244" cy="196" r="4" />
          <circle cx="276" cy="204" r="3.5" />
          <circle cx="258" cy="178" r="3" />
          <circle cx="282" cy="175" r="4.5" />
        </g>

        {/* Lớp kem sữa bọt sóng tràn miệng ly */}
        <path
          d="M216,125 C216,113 230,104 244,109 C252,101 268,101 276,109 C290,104 304,113 304,125 C304,132 296,136 289,134 C284,132 281,144 275,144 C269,144 267,133 260,134 C253,135 250,147 244,147 C238,147 236,134 230,134 C223,135 216,132 216,125 Z"
          fill="#FFF9F2"
          stroke="#14433D"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Rắc bột matcha & cốm hồng trên lớp bọt kem */}
        <circle cx="242" cy="118" r="2.5" fill="var(--cta-bg, #A6EC62)" />
        <circle cx="260" cy="115" r="2.5" fill="var(--hero-accent-1, #FF6B9D)" />
        <circle cx="277" cy="120" r="2.5" fill="var(--cta-bg, #A6EC62)" />

        {/* Bong bóng sủi bọt bay lên khỏi miệng ly */}
        <g fill="#FFF9F2" stroke="#14433D" strokeWidth="2.5">
          <circle cx="240" cy="90" r="5" />
          <circle cx="256" cy="74" r="3.5" />
          <circle cx="312" cy="96" r="4.5" fill="var(--hero-accent-1, #FF6B9D)" />
        </g>
      </g>

      {/* =====================================================================
          TÔ PHỞ / MÌ VIỆT NAM (Bên trái/trung tâm)
          ===================================================================== */}
      <g>
        {/* Bóng đổ dưới chân tô */}
        <ellipse
          cx="140"
          cy="266"
          rx="62"
          ry="14"
          fill="#14433D"
          opacity="0.18"
        />

        {/* Khói thơm uốn lượn phía trên tô */}
        <g
          fill="none"
          stroke="#FFF9F2"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path d="M98,122 C90,108 106,96 98,82" />
          <path d="M138,112 C130,96 148,84 140,68" />
          <path d="M178,120 C172,106 186,96 180,82" />
        </g>

        {/* Đôi đũa gác chéo ngang miệng tô */}
        <g>
          <path
            d="M42,118 L206,154 C209,155 210,159 207,160 L40,127 C37,126 38,118 42,118 Z"
            fill="#FDE68A"
            stroke="#14433D"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M52,98 L214,146 C217,147 217,151 214,152 L49,107 C46,106 48,98 52,98 Z"
            fill="#FFD6A5"
            stroke="#14433D"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Đầu đũa nhấn màu Candy Pink */}
          <path
            d="M42,118 L66,123 L64,132 L40,127 C37,126 38,118 42,118 Z"
            fill="var(--hero-accent-1, #FF6B9D)"
            stroke="#14433D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M52,98 L75,105 L72,113 L49,107 C46,106 48,98 52,98 Z"
            fill="var(--hero-accent-1, #FF6B9D)"
            stroke="#14433D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>

        {/* Chân đế tô */}
        <path
          d="M104,244 L176,244 L170,262 C170,266 110,266 110,262 Z"
          fill="#FFF9F2"
          stroke="#14433D"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Thân tô Berry Crimson */}
        <path
          d="M54,174 C54,226 92,252 140,252 C188,252 226,226 226,174 Z"
          fill="var(--hero-left, #E50046)"
          stroke="#14433D"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Dải họa tiết sóng retro trên thân tô */}
        <path
          d="M62,202 C78,214 96,192 114,204 C132,216 148,192 166,204 C184,216 202,196 218,202"
          fill="none"
          stroke="#FFF9F2"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M72,220 C88,230 104,214 122,222 C140,230 156,214 174,222 C188,228 200,220 208,218"
          fill="none"
          stroke="var(--hero-accent-1, #FF6B9D)"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Vành miệng tô */}
        <ellipse
          cx="140"
          cy="174"
          rx="86"
          ry="31"
          fill="#FFF9F2"
          stroke="#14433D"
          strokeWidth="4"
        />

        {/* Nước dùng vàng óng Apricot Glow */}
        <ellipse
          cx="140"
          cy="175"
          rx="76"
          ry="23"
          fill="var(--color-pop-apricot, #FFE0C2)"
          stroke="#14433D"
          strokeWidth="3"
        />

        {/* Sợi phở mềm mại cuộn tròn trong tô */}
        <g
          fill="none"
          stroke="#FFF9F2"
          strokeWidth="5.5"
          strokeLinecap="round"
        >
          <path d="M84,176 C100,164 124,186 146,170" />
          <path d="M96,184 C118,172 142,192 168,176" />
          <path d="M124,166 C146,158 172,178 194,168" />
        </g>
        <g
          fill="none"
          stroke="#14433D"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M86,178 C102,167 124,187 146,172" />
          <path d="M98,186 C120,175 142,192 166,178" />
        </g>

        {/* Lát thịt bò / topping mềm mại */}
        <ellipse
          cx="114"
          cy="167"
          rx="18"
          ry="9"
          transform="rotate(-12 114 167)"
          fill="#FFD6A5"
          stroke="#14433D"
          strokeWidth="2.8"
        />
        <ellipse
          cx="154"
          cy="164"
          rx="16"
          ry="8.5"
          transform="rotate(10 154 164)"
          fill="#FFD6A5"
          stroke="#14433D"
          strokeWidth="2.8"
        />

        {/* Lát chanh tươi nổi bật trên miệng tô */}
        <g transform="translate(182 154) rotate(16)">
          <path
            d="M-20,0 A20,20 0 0,1 20,0 Z"
            fill="var(--cta-bg, #A6EC62)"
            stroke="#14433D"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M-14,-2 A14,14 0 0,1 14,-2 Z"
            fill="#FFF9F2"
          />
          <path
            d="M0,-2 L-8,-11 M0,-2 L0,-14 M0,-2 L8,-11"
            stroke="var(--cta-bg, #A6EC62)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Lá thơm húng quế & hành lá */}
        <g stroke="#14433D" strokeWidth="2.5" strokeLinejoin="round">
          <path
            d="M84,166 C74,154 88,142 100,152 C106,158 96,168 84,166 Z"
            fill="var(--color-box-green, #22A538)"
          />
          <path
            d="M128,183 C122,171 138,162 148,172 C152,178 140,187 128,183 Z"
            fill="var(--cta-bg, #A6EC62)"
          />
          <circle cx="136" cy="158" r="4" fill="var(--color-box-green, #22A538)" />
          <circle cx="170" cy="180" r="3.5" fill="var(--hero-left, #E50046)" />
        </g>
      </g>

      {/* =====================================================================
          CHẤM & TIA SPARKLE POP-ART TRANG TRÍ XUNG QUANH
          ===================================================================== */}
      <g aria-hidden="true">
        {/* Ngôi sao 4 cánh trái trên */}
        <path
          d="M46,66 C48,78 52,82 64,84 C52,86 48,90 46,102 C44,90 40,86 28,84 C40,82 44,78 46,66 Z"
          fill="var(--cta-bg, #A6EC62)"
          stroke="#14433D"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Ngôi sao 4 cánh phải dưới */}
        <path
          d="M324,186 C325.5,194 328,196.5 336,198 C328,199.5 325.5,202 324,210 C322.5,202 320,199.5 312,198 C320,196.5 322.5,194 324,186 Z"
          fill="var(--hero-accent-1, #FF6B9D)"
          stroke="#14433D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Chấm pop-art nhỏ */}
        <circle
          cx="316"
          cy="144"
          r="5"
          fill="var(--cta-bg, #A6EC62)"
          stroke="#14433D"
          strokeWidth="2.2"
        />
        <circle
          cx="42"
          cy="218"
          r="4.5"
          fill="var(--hero-accent-1, #FF6B9D)"
          stroke="#14433D"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

export interface SparkleBurstProps {
  className?: string;
  color?: string;
}

/**
 * Ngôi sao 4 cánh / tia pop-art retro dùng trang trí Hero và các khối nổi bật.
 */
export function SparkleBurst({
  className = '',
  color = 'currentColor',
}: SparkleBurstProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 select-none ${className}`.trim()}
    >
      {/* Ngôi sao 4 cánh chính */}
      <path
        fill={color}
        d="M32,4 C34.5,22 42,29.5 60,32 C42,34.5 34.5,42 32,60 C29.5,42 22,34.5 4,32 C22,29.5 29.5,22 32,4 Z"
      />
      {/* Tia chấm phụ cân bằng bố cục pop-art */}
      <path
        fill={color}
        d="M13,8 C13.8,12 15,13.2 19,14 C15,14.8 13.8,16 13,20 C12.2,16 11,14.8 7,14 C11,13.2 12.2,12 13,8 Z"
      />
      <circle cx="51" cy="51" r="3.5" fill={color} />
    </svg>
  );
}

export type CategoryStickerType = 'FOOD' | 'DRINK';

export interface CategoryStickerProps {
  type: CategoryStickerType;
  className?: string;
}

/**
 * Huy hiệu sticker vector nhỏ sắc nét cho tab/badge phân loại Món ăn & Đồ uống.
 */
export function CategorySticker({
  type,
  className = 'w-6 h-6',
}: CategoryStickerProps) {
  if (type === 'FOOD') {
    return (
      <svg
        viewBox="0 0 36 36"
        aria-hidden="true"
        focusable="false"
        className={`inline-block shrink-0 select-none ${className}`.trim()}
      >
        {/* Nền tem tròn viền forest */}
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="var(--color-pop-apricot, #FFE0C2)"
          stroke="#14433D"
          strokeWidth="2.4"
        />
        {/* Đũa nhỏ */}
        <path
          d="M10,11 L24,15 M11,8.5 L25,13"
          stroke="#14433D"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Thân tô */}
        <path
          d="M8.5,17.5 C8.5,23.5 12.5,27 18,27 C23.5,27 27.5,23.5 27.5,17.5 Z"
          fill="var(--hero-left, #E50046)"
          stroke="#14433D"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Miệng tô */}
        <ellipse
          cx="18"
          cy="17.5"
          rx="9.5"
          ry="2.6"
          fill="#FFF9F2"
          stroke="#14433D"
          strokeWidth="2"
        />
        {/* Điểm nhấn lá xanh */}
        <circle cx="15" cy="17.2" r="1.6" fill="var(--color-box-green, #22A538)" />
        <circle cx="20.5" cy="17.2" r="1.4" fill="var(--cta-bg, #A6EC62)" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      focusable="false"
      className={`inline-block shrink-0 select-none ${className}`.trim()}
    >
      {/* Nền tem tròn viền forest */}
      <circle
        cx="18"
        cy="18"
        r="15.5"
        fill="var(--color-pop-mint, #BBF7D0)"
        stroke="#14433D"
        strokeWidth="2.4"
      />
      {/* Ống hút Candy Pink */}
      <path
        d="M19,13 L23.5,6.5"
        stroke="var(--hero-accent-1, #FF6B9D)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M19,13 L23.5,6.5"
        stroke="#14433D"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Ly đồ uống */}
      <path
        d="M12,14 L24,14 L22.5,26.5 C22.3,27.6 20.5,28.5 18,28.5 C15.5,28.5 13.7,27.6 13.5,26.5 Z"
        fill="var(--cta-bg, #A6EC62)"
        stroke="#14433D"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Bọt kem trắng trên miệng ly */}
      <path
        d="M11,14 C11,11.5 14,10.5 16,11.8 C17.5,10.2 20,10.2 21.5,11.8 C23.5,10.8 25,12 25,14 Z"
        fill="#FFF9F2"
        stroke="#14433D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Hạt trân châu */}
      <circle cx="15.8" cy="25" r="1.4" fill="#4E0720" />
      <circle cx="19.8" cy="25.2" r="1.4" fill="#4E0720" />
      <circle cx="18" cy="22.8" r="1.2" fill="#FFF9F2" />
    </svg>
  );
}
