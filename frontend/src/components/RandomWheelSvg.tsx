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
const CY = 215;
const OUTER_R = 186;
const SLICE_R = 182;
const HUB_R = 42;
const TEXT_OUTER_R = 168; // Khoảng chữ an toàn từ r = 56 đến r = 168 (cách tâm HUB_R = 42 một khoảng thoáng 14px)

const SLICE_PALETTE: readonly SliceStyle[] = [
  { bg: '#8B5CF6', text: '#FFFFFF' }, // Tím violet
  { bg: '#EC4899', text: '#FFFFFF' }, // Hồng cánh sen
  { bg: '#0891B2', text: '#FFFFFF' }, // Xanh cyan
  { bg: '#F59E0B', text: '#14433D' }, // Cam vàng hổ phách
  { bg: '#0D9488', text: '#FFFFFF' }, // Xanh ngọc
  { bg: '#E11D48', text: '#FFFFFF' }, // Đỏ berry
  { bg: '#6366F1', text: '#FFFFFF' }, // Tím indigo
  { bg: '#15803D', text: '#FFFFFF' }, // Xanh lá
] as const;

function getSliceStyles(count: number): SliceStyle[] {
  const paletteLen = SLICE_PALETTE.length;
  return Array.from({ length: count }, (_, idx) => {
    // Tránh múi cuối trùng màu múi đầu (index 0) khi count - 1 chia hết cho độ dài bảng màu
    if (count > 1 && idx === count - 1 && idx % paletteLen === 0) {
      return SLICE_PALETTE[2];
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
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0F172A" floodOpacity="0.18" />
          </filter>

          {/* Bóng đổ nhẹ cho tâm trắng */}
          <filter id={hubShadowId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="2" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.16" />
          </filter>

          {/* Bóng đổ nhẹ cho kim chỉ 12h */}
          <filter id={pointerShadowId} x="-35%" y="-25%" width="170%" height="165%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* Đĩa nền ngoài cùng với bóng đổ 3D mềm và viền mảnh tinh tế 2.5px */}
        <circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth={2.5}
          filter={`url(#${wheelShadowId})`}
          aria-hidden="true"
        />

        {/* Nhóm bánh xe xoay quanh tâm (200, 215) theo chiều kim đồng hồ */}
        <g transform={`rotate(${rotationDeg} ${CX} ${CY})`}>
          {count === 0 ? (
            <g>
              <circle cx={CX} cy={CY} r={SLICE_R} fill="#F8FAFC" stroke="#E2E8F0" strokeWidth={1.5} />
              <text
                x={CX}
                y={CY - 102}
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
                y={CY - 108}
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
                      stroke="#FFFFFF"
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

          {/* Viền tròn mảnh làm nét lại mép ngoài các múi */}
          <circle
            cx={CX}
            cy={CY}
            r={SLICE_R}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2}
            pointerEvents="none"
          />
        </g>

        {/* Tâm vòng tròn trắng tinh sạch với viền xám nhạt mảnh */}
        <circle
          cx={CX}
          cy={CY}
          r={HUB_R}
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth={2}
          filter={`url(#${hubShadowId})`}
          aria-hidden="true"
        />

        {/* Kim chỉ tam giác đỉnh 12 giờ — màu tím viền trắng sắc nét, nảy nhẹ khi qua ranh giới múi */}
        <g
          aria-hidden="true"
          className="transition-transform duration-100 ease-out motion-reduce:transition-none"
          style={{
            transform: pointerBounce ? 'rotate(-16deg)' : 'rotate(0deg)',
            transformOrigin: '200px 8px',
            transformBox: 'view-box',
          }}
        >
          <path
            d="M 200 40 L 186 11 Q 185 5 191 5 L 209 5 Q 215 5 214 11 Z"
            fill="#7C3AED"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinejoin="round"
            filter={`url(#${pointerShadowId})`}
          />
        </g>
      </svg>

      {/* Nút tròn trung tâm đặt chồng chính xác tại tâm (200, 215) của viewBox 400x420 */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[19.5%] aspect-square"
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
            'bg-[#FFFFFF] text-[#14433D]',
            'font-sans text-xs sm:text-sm font-black tracking-wider uppercase',
            'transition-transform duration-150 motion-reduce:transition-none motion-reduce:transform-none',
            'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#8B5CF6]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]',
            isDisabled
              ? 'cursor-not-allowed opacity-70'
              : 'cursor-pointer hover:bg-[#F8FAFC] hover:scale-105 active:scale-95',
          ].join(' ')}
        >
          <span>{isDisabled ? '...' : 'QUAY'}</span>
        </button>
      </div>
    </div>
  );
}
