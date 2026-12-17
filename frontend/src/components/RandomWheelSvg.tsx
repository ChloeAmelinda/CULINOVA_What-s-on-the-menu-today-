import { useId } from 'react';

export interface RandomWheelSliceItem {
  id: number | string;
  name: string;
}

export interface RandomWheelSvgProps {
  items: RandomWheelSliceItem[];
  rotationDeg: number; // góc xoay hiện tại (độ) theo chiều kim đồng hồ; lát index 0 nằm tại đỉnh 12h khi rotationDeg = 0
  pointerBounce: boolean;
  spinning: boolean;
  onSpinClick: () => void;
  disabled?: boolean;
}

interface SliceStyle {
  readonly bg: string;
  readonly text: string;
}

const VIEW_W = 400;
const VIEW_H = 420;
const CX = 200;
const CY = 216;
const OUTER_R = 190;
const BEZEL_DOT_R = 183;
const SLICE_R = 176;
const HUB_R = 42;
const TEXT_OUTER_R = 162; // Khoảng chữ an toàn từ r = 56 đến r = 162 (cách tâm HUB_R = 42 một khoảng thoáng 14px)
const BEZEL_DOT_COUNT = 16;

const DARK_INK = '#14433D';
const LIGHT_INK = '#FFFFFF';
const DARK_INK_LUMINANCE = 0.045; // Độ sáng tương đối WCAG 2.1 của Deep Forest Teal (#14433D)

/**
 * Bảng màu Olipop Retro-Modern (đồng bộ DESIGN.md), xen kẽ giữa tông trầm sang trọng
 * và tông pastel kem tươi. Mỗi múi đạt tương phản chữ WCAG AA >= 4.5:1.
 */
const OLIPOP_SLICE_COLORS: readonly string[] = [
  '#E50046', // Berry Crimson
  '#FDE68A', // Honey Cream
  '#007B66', // Emerald Teal
  '#FFD6A5', // Peach Sorbet
  '#4E0720', // Deep Burgundy
  '#A6EC62', // Bright Lime
  '#14433D', // Deep Forest Teal
  '#E9D5FF', // Lavender Pop
  '#15803D', // Orchard Green
  '#FECDD3', // Rose Blush
] as const;

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linearize = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function getContrastingTextColor(bgHex: string): typeof LIGHT_INK | typeof DARK_INK {
  const lum = relativeLuminance(bgHex);
  const contrastWithWhite = (1 + 0.05) / (lum + 0.05);
  const contrastWithForest = (lum + 0.05) / (DARK_INK_LUMINANCE + 0.05);
  return contrastWithWhite >= contrastWithForest ? LIGHT_INK : DARK_INK;
}

const SLICE_PALETTE: readonly SliceStyle[] = OLIPOP_SLICE_COLORS.map((bg) => ({
  bg,
  text: getContrastingTextColor(bg),
}));

const BEZEL_DOTS = Array.from({ length: BEZEL_DOT_COUNT }, (_, idx) => {
  const angleDeg = -90 + (idx * 360) / BEZEL_DOT_COUNT;
  return {
    idx,
    ...polarToCartesian(CX, CY, BEZEL_DOT_R, angleDeg),
    accent: idx % 2 === 0,
  };
});

function getSliceStyles(count: number): SliceStyle[] {
  const paletteLen = SLICE_PALETTE.length;
  return Array.from({ length: count }, (_, idx) => {
    // Tránh múi cuối trùng màu múi đầu (index 0) khi count - 1 chia hết cho độ dài bảng màu
    if (count > 1 && idx === count - 1 && idx % paletteLen === 0) {
      return SLICE_PALETTE[3];
    }
    return SLICE_PALETTE[idx % paletteLen];
  });
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function buildSlicePath(startAngle: number, endAngle: number, radius: number): string {
  const start = polarToCartesian(CX, CY, radius, startAngle);
  const end = polarToCartesian(CX, CY, radius, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${CX} ${CY} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function truncateLabel(name: string, maxChars: number): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
}

function getLabelFontSize(count: number, labelLength: number): number {
  if (count <= 4) {
    if (labelLength <= 12) return 15;
    if (labelLength <= 14) return 14;
    return 13;
  }
  if (count <= 8) return labelLength <= 13 ? 13.5 : 12.5;
  if (count <= 14) return 11;
  if (count <= 24) return 9.2;
  return 7.8;
}

export function RandomWheelSvg({
  items,
  rotationDeg,
  pointerBounce,
  spinning,
  onSpinClick,
  disabled = false,
}: RandomWheelSvgProps) {
  const uid = useId();
  const wheelShadowId = `${uid}-wheel-shadow`;
  const hubShadowId = `${uid}-hub-shadow`;
  const pointerShadowId = `${uid}-pointer-shadow`;

  const count = items.length;
  const sliceAngle = count > 0 ? 360 / count : 360;
  const isDisabled = Boolean(disabled || spinning);
  const maxChars = count <= 6 ? 16 : count <= 14 ? 14 : count <= 24 ? 12 : 10;
  const sliceStroke = count > 18 ? 1.1 : 2;
  const sliceStyles = getSliceStyles(count);

  const wheelAriaLabel =
    count > 0
      ? `Vòng quay chọn món ngẫu nhiên gồm ${count} lựa chọn: ${items.map((item) => item.name).join(', ')}`
      : 'Vòng quay chọn món ngẫu nhiên hiện chưa có món nào';

  return (
    <div className="relative mx-auto w-full max-w-[400px] select-none aspect-[400/420]">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-full w-full overflow-visible"
        role="img"
        aria-label={wheelAriaLabel}
      >
        <defs>
          {/* Bóng đổ mềm 3D cho bánh xe */}
          <filter id={wheelShadowId} x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#14433D" floodOpacity="0.22" />
          </filter>

          {/* Bóng đổ nhẹ cho tâm vòng quay */}
          <filter id={hubShadowId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#14433D" floodOpacity="0.24" />
          </filter>

          {/* Bóng đổ nhẹ cho kim chỉ 12h */}
          <filter id={pointerShadowId} x="-35%" y="-25%" width="170%" height="165%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#14433D" floodOpacity="0.28" />
          </filter>
        </defs>

        {/* Vành ngoài Olipop Deep Forest Teal với viền kem mảnh nổi bật trên cả Light & Dark Mode */}
        <circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="#14433D"
          stroke="#E8DFD5"
          strokeOpacity={0.85}
          strokeWidth={2.5}
          filter={`url(#${wheelShadowId})`}
          aria-hidden="true"
        />

        {/* Các đinh tán / chấm đèn trang trí nhẹ nhàng quanh vành ngoài */}
        <g aria-hidden="true">
          {BEZEL_DOTS.map((dot) => (
            <circle
              key={dot.idx}
              cx={dot.x}
              cy={dot.y}
              r={dot.accent ? 3.2 : 2.2}
              fill={dot.accent ? '#FDE68A' : '#FFF9F2'}
              fillOpacity={dot.accent ? 0.95 : 0.72}
            />
          ))}
        </g>

        {/* Nhóm bánh xe xoay quanh tâm (200, 216) theo chiều kim đồng hồ */}
        <g
          transform={`rotate(${rotationDeg} ${CX} ${CY})`}
          style={{ willChange: spinning ? 'transform' : 'auto' }}
        >
          {count === 0 ? (
            <g>
              <circle cx={CX} cy={CY} r={SLICE_R} fill="#FFF9F2" stroke="#E8DFD5" strokeWidth={1.5} />
              <text
                x={CX}
                y={CY - 96}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#4A635E"
                fontSize={14}
                fontWeight={700}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                Chưa có món để quay
              </text>
            </g>
          ) : count === 1 ? (
            <g>
              <title>{items[0].name}</title>
              <circle cx={CX} cy={CY} r={SLICE_R} fill={sliceStyles[0].bg} />
              <text
                x={CX}
                y={CY - 102}
                textAnchor="middle"
                dominantBaseline="central"
                fill={sliceStyles[0].text}
                fontSize={15}
                fontWeight={800}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {truncateLabel(items[0].name, maxChars)}
              </text>
            </g>
          ) : (
            <g>
              {items.map((item, idx) => {
                const startAngle = -90 - sliceAngle / 2 + idx * sliceAngle;
                const endAngle = startAngle + sliceAngle;
                const centerAngle = startAngle + sliceAngle / 2;
                const style = sliceStyles[idx];
                const label = truncateLabel(item.name, maxChars);
                const fontSize = getLabelFontSize(count, label.length);

                return (
                  <g key={`${item.id}-${idx}`}>
                    <title>{item.name}</title>
                    <path
                      d={buildSlicePath(startAngle, endAngle, SLICE_R)}
                      fill={style.bg}
                      stroke="#FFF9F2"
                      strokeWidth={sliceStroke}
                      strokeLinejoin="round"
                    />
                    <g transform={`rotate(${centerAngle} ${CX} ${CY})`}>
                      <text
                        x={CX + TEXT_OUTER_R}
                        y={CY}
                        textAnchor="end"
                        dominantBaseline="central"
                        fill={style.text}
                        fontSize={fontSize}
                        fontWeight={800}
                        letterSpacing="-0.02em"
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {label}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          )}

          {/* Viền kem ấm làm nét mép ngoài các múi */}
          <circle
            cx={CX}
            cy={CY}
            r={SLICE_R}
            fill="none"
            stroke="#FFF9F2"
            strokeWidth={2.5}
            pointerEvents="none"
          />
        </g>

        {/* Vành cổ tâm vòng quay Deep Forest + mặt kem ấm sắc nét cả Light & Dark Mode */}
        <circle
          cx={CX}
          cy={CY}
          r={HUB_R + 3}
          fill="#14433D"
          stroke="#FFF9F2"
          strokeWidth={2.5}
          filter={`url(#${hubShadowId})`}
          aria-hidden="true"
        />
        <circle
          cx={CX}
          cy={CY}
          r={HUB_R - 2}
          fill="#FFF9F2"
          aria-hidden="true"
        />

        {/* Kim chỉ tam giác đỉnh 12 giờ — Berry Crimson viền kem sắc nét + đinh tán vàng, nảy nhẹ khi qua ranh giới múi */}
        <g
          aria-hidden="true"
          className="transition-transform duration-100 ease-out motion-reduce:transition-none"
          style={{
            transform: pointerBounce ? 'rotate(-16deg)' : 'rotate(0deg)',
            transformOrigin: '200px 10px',
            transformBox: 'view-box',
          }}
        >
          <path
            d="M 200 44 L 185 13 Q 184 6 191 6 L 209 6 Q 216 6 215 13 Z"
            fill="#E50046"
            stroke="#FFF9F2"
            strokeWidth={3}
            strokeLinejoin="round"
            filter={`url(#${pointerShadowId})`}
          />
          <circle cx={200} cy={15} r={3.5} fill="#FDE68A" />
        </g>
      </svg>

      {/* Nút tròn trung tâm đặt chồng chính xác tại tâm (200, 216) của viewBox 400x420 */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[19%] aspect-square"
        style={{ left: '50%', top: `${(CY / VIEW_H) * 100}%` }}
      >
        <button
          type="button"
          onClick={onSpinClick}
          disabled={isDisabled}
          aria-label={spinning ? 'Đang quay vòng quay chọn món' : 'Quay vòng quay chọn món ngẫu nhiên'}
          aria-busy={spinning}
          className={[
            'pointer-events-auto flex h-full w-full items-center justify-center rounded-full',
            'bg-[#FFF9F2] text-[#14433D]',
            'font-sans text-xs sm:text-sm font-black tracking-wider uppercase',
            'transition-[transform,background-color] duration-150 motion-reduce:transition-none motion-reduce:transform-none',
            'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#A6EC62]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#14433D]',
            isDisabled
              ? 'cursor-not-allowed opacity-70'
              : 'cursor-pointer hover:bg-[#A6EC62] hover:scale-105 active:scale-95',
          ].join(' ')}
        >
          <span>{isDisabled ? '...' : 'QUAY'}</span>
        </button>
      </div>
    </div>
  );
}
