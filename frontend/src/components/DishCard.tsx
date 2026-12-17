import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Ban, Clock, ShieldCheck } from 'lucide-react';
import type { DishCardDto } from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { CategorySticker } from './illustrations/OlipopIllustrations';
import { StarRating } from './StarRating';

function pickEmoji(dish: DishCardDto): string {
  const n = dish.name.toLowerCase();
  if (dish.itemType === 'DRINK') {
    if (n.includes('cà phê') || n.includes('bạc xỉu')) return '🧋';
    if (n.includes('matcha')) return '🍵';
    if (n.includes('cam') || n.includes('tắc')) return '🍊';
    if (n.includes('bơ')) return '🥑';
    if (n.includes('dưa hấu')) return '🍉';
    if (n.includes('đào')) return '🍑';
    if (n.includes('đậu nành') || n.includes('hạt')) return '🥛';
    return '🍹';
  }
  if (n.includes('phở') || n.includes('bún') || n.includes('ramen') || n.includes('mì cay')) return '🍜';
  if (n.includes('mì ý')) return '🍝';
  if (n.includes('pizza')) return '🍕';
  if (n.includes('bít tết')) return '🥩';
  if (n.includes('salad')) return '🥗';
  if (n.includes('bánh mì')) return '🥖';
  if (n.includes('trứng')) return '🍳';
  if (n.includes('kimbap')) return '🍙';
  if (n.includes('gỏi cuốn')) return '🌯';
  if (n.includes('cháo') || n.includes('canh')) return '🍲';
  return '🍛';
}

function pickHoverBg(dish: DishCardDto): string {
  if (dish.itemType === 'DRINK') {
    const mod = dish.id % 3;
    return mod === 0 ? 'group-hover:bg-pop-purple' : mod === 1 ? 'group-hover:bg-pop-peach' : 'group-hover:bg-pop-honey';
  }
  const mod = dish.id % 4;
  return mod === 0
    ? 'group-hover:bg-pop-apricot'
    : mod === 1
      ? 'group-hover:bg-pop-butter'
      : mod === 2
        ? 'group-hover:bg-pop-mint'
        : 'group-hover:bg-pop-rose';
}

const CUISINE_LABEL: Record<string, string> = {
  VIET: 'Việt',
  ASIA: 'Á',
  EUROPE: 'Âu',
  OTHER: 'Khác',
};

export function DishCard({
  dish,
  mode = 'COOK',
  compact = false,
  variant = 'card',
}: {
  dish: DishCardDto;
  mode?: 'COOK' | 'EAT_OUT';
  compact?: boolean;
  variant?: 'card' | 'showcase';
}) {
  const { formatVnd } = useCurrency();
  const shouldReduceMotion = useReducedMotion();
  const blocked = dish.healthStatus === 'DANGER';
  const warn = dish.healthStatus === 'WARN';
  const isBudget = (dish.estimatedCookPriceVnd ?? 999999) <= 25000;

  const displayPrice =
    mode === 'EAT_OUT' && dish.eatOutMinPriceVnd != null
      ? dish.eatOutMaxPriceVnd != null && dish.eatOutMaxPriceVnd !== dish.eatOutMinPriceVnd
        ? `${formatVnd(dish.eatOutMinPriceVnd)} – ${formatVnd(dish.eatOutMaxPriceVnd)}`
        : formatVnd(dish.eatOutMinPriceVnd)
      : formatVnd(dish.estimatedCookPriceVnd ?? dish.eatOutMinPriceVnd);

  const showcaseStampText = blocked
    ? 'Dị ứng'
    : dish.representative
      ? 'Nổi bật'
      : isBudget
        ? 'Tiết kiệm'
        : 'An toàn';

  const cardStampText = blocked
    ? 'Dị ứng'
    : dish.representative
      ? 'Nổi bật'
      : isBudget
        ? 'Tiết kiệm'
        : null;

  const cuisineText = CUISINE_LABEL[dish.cuisineType] ?? dish.cuisineType;
  const avgRating = Number(dish.avgRating ?? 0);
  const reviewCount = Number(dish.reviewCount ?? 0);

  if (variant === 'showcase') {
    return (
      <Link
        to={`/dishes/${dish.id}`}
        className="group flex w-54 shrink-0 flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
      >
        <motion.div
          whileHover={shouldReduceMotion ? undefined : { y: -5 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="flex w-full flex-col"
        >
          {/* Khung ảnh cố định bo góc rounded-3xl full-bleed, chuyển động hover 100% GPU (scale, translateY, opacity) */}
          <div className="relative h-54 w-54">
            <div
              className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-sand-border bg-cream shadow-[var(--shadow-card)] transition-shadow duration-300 group-hover:shadow-[var(--shadow-card-hover)] group-focus-visible:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none ${pickHoverBg(dish)}`}
            >
              {dish.imageUrl ? (
                <img
                  src={dish.imageUrl}
                  alt={dish.name}
                  loading="lazy"
                  className={`h-full w-full object-cover will-change-transform transition-transform duration-300 ease-out group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}
                />
              ) : (
                <span
                  className={`text-7xl transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none ${blocked ? 'opacity-50 grayscale' : ''}`}
                >
                  {pickEmoji(dish)}
                </span>
              )}

              {/* Scrim nhẹ ở đáy khi hover để nút Xem công thức nổi rõ trên ảnh sáng */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 via-black/15 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
              />

              {/* Giá tiền luôn hiển thị nổi bật để người dùng quét ngân sách trong < 1 giây */}
              <span className="pointer-events-none absolute top-3 left-3 rounded-full border border-sand-border/60 bg-white/95 px-3 py-1 text-xs font-black tabular-nums text-forest shadow-sm backdrop-blur-xs">
                {displayPrice}
              </span>

              {/* Pill CTA trượt mượt khi hover/focus */}
              <span className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2.5 rounded-full bg-forest px-3.5 py-2 text-center text-xs font-extrabold text-white opacity-0 shadow-lg transition-[transform,opacity] duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
                {blocked ? 'Xem món thay thế' : 'Xem công thức'}
              </span>
            </div>

            {/* 1 tem răng cưa tinh tế ở góc trên phải, gọn gàng không che ảnh món */}
            <span
              className={`stamp pointer-events-none absolute -top-2 -right-2 z-10 flex h-11 w-11 rotate-12 items-center justify-center p-1 text-center text-[9.5px] leading-tight font-black text-white shadow-sm transition-transform duration-200 group-hover:rotate-0 group-focus-visible:rotate-0 motion-reduce:transition-none ${
                blocked ? 'bg-health-danger' : 'bg-badge-teal'
              }`}
            >
              {showcaseStampText}
            </span>
          </div>

          {/* Tên món (.heading-ui), đánh giá sao & dòng phụ gọn */}
          <div className="mt-3 flex flex-col items-start gap-1 px-1 text-left">
            <h3 title={dish.name} className="heading-ui line-clamp-1 w-full text-[15px] text-forest">
              {dish.name}
            </h3>
            <StarRating mode="readOnly" compact size="xs" value={avgRating} reviewCount={reviewCount} />
            <span className="line-clamp-1 text-[11px] font-semibold text-sage">
              {dish.itemType === 'DRINK' ? 'Đồ uống' : `Món ${cuisineText}`}
              {dish.prepTimeMins != null ? ` · ${dish.prepTimeMins} phút` : ''}
              {warn && <span className="font-bold text-health-warn"> · Lưu ý bệnh lý</span>}
            </span>
          </div>
        </motion.div>
      </Link>
    );
  }

  const allergenTitle = dish.allergenWarnings
    .map((w) => `${w.tagName} (${w.matchedIngredients.join(', ')})`)
    .join('; ');
  const allergenShort = dish.allergenWarnings.map((w) => w.tagName).join(', ');

  const conditionTitle = dish.conditionWarnings
    .map((w) => `${w.tagName} (${w.matchedIngredients.join(', ')})`)
    .join('; ');
  const conditionShort = dish.conditionWarnings.map((w) => w.tagName).join(', ');

  return (
    <Link
      to={`/dishes/${dish.id}`}
      className={`group relative flex rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${compact ? 'w-68 shrink-0' : 'w-full'}`}
    >
      <motion.div
        whileHover={shouldReduceMotion ? undefined : { y: -4 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        className="surface-card surface-card-interactive flex w-full flex-col overflow-hidden group-hover:border-forest/35 group-focus-visible:border-forest/45 motion-reduce:transition-none"
      >
        {/* Khung ảnh món ăn giảm nhiễu overlay: 1 pill góc trên trái + tem gọn góc trên phải chỉ khi nổi bật/tiết kiệm/dị ứng */}
        <div
          className={`relative flex h-48 items-center justify-center overflow-hidden bg-cream transition-colors duration-300 motion-reduce:transition-none ${pickHoverBg(dish)}`}
        >
          {dish.imageUrl ? (
            <img
              src={dish.imageUrl}
              alt={dish.name}
              loading="lazy"
              className={`h-full w-full object-cover will-change-transform transition-transform duration-300 ease-out group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}
            />
          ) : (
            <span
              className={`text-6xl transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}
            >
              {pickEmoji(dish)}
            </span>
          )}

          {/* Scrim nhẹ ở đáy khi hover */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 via-black/15 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
          />

          {/* 1 pill gọn góc trên trái kết hợp Loại + Ẩm thực */}
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-sand-border/60 bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-forest shadow-2xs backdrop-blur-xs">
            <CategorySticker type={dish.itemType} className="h-3.5 w-3.5 shrink-0" />
            <span>
              {dish.itemType === 'DRINK' ? 'Đồ uống' : 'Món ăn'} · {cuisineText}
            </span>
          </span>

          {/* Góc trên phải: chỉ hiện tem gọn khi blocked, Nổi bật hoặc Tiết kiệm */}
          {cardStampText && (
            <span
              className={`stamp pointer-events-none absolute top-2.5 right-2.5 flex h-12 w-12 rotate-12 items-center justify-center p-1 text-center text-[10px] leading-tight font-black text-white shadow-sm transition-transform duration-200 group-hover:rotate-0 group-focus-visible:rotate-0 motion-reduce:transition-none ${
                blocked ? 'bg-health-danger' : 'bg-badge-teal'
              }`}
            >
              {cardStampText}
            </span>
          )}

          {/* Pill CTA trượt lên khi hover/focus */}
          <span className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-3 rounded-full bg-forest px-4 py-2 text-center text-xs font-extrabold text-white opacity-0 shadow-lg transition-[transform,opacity] duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
            {blocked ? 'Xem cảnh báo & món thay thế' : 'Xem công thức & Shopping List'}
          </span>
        </div>

        {/* Phân tầng thân thẻ sạch sẽ: Tên món → Sao & Thời gian nấu → Đèn sức khỏe (1 dòng gọn) → Dải giá nổi bật */}
        <div className="flex flex-1 flex-col gap-2.5 p-4">
          <h3 title={dish.name} className="heading-ui line-clamp-1 text-base text-forest">
            {dish.name}
          </h3>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sage">
            <StarRating mode="readOnly" compact size="xs" value={avgRating} reviewCount={reviewCount} />
            {dish.prepTimeMins != null && (
              <span className="inline-flex items-center gap-1 font-semibold">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {dish.prepTimeMins} phút
              </span>
            )}
          </div>

          {/* Đèn sức khỏe 1 dòng gọn dùng token bg-health-*-bg chuẩn Light & Dark Mode (BR-04 / BR-08) */}
          {blocked ? (
            <div
              title={`Chứa chất dị ứng: ${allergenTitle}`}
              className="flex items-center gap-1.5 rounded-xl border border-health-danger-border bg-health-danger-bg px-2.5 py-1.5 text-xs font-bold text-health-danger"
            >
              <Ban className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Dị ứng: {allergenShort}</span>
            </div>
          ) : warn ? (
            <div
              title={`Lưu ý bệnh lý: ${conditionTitle}`}
              className="flex items-center gap-1.5 rounded-xl border border-health-warn-border bg-health-warn-bg px-2.5 py-1.5 text-xs font-bold text-health-warn"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Lưu ý: {conditionShort}</span>
            </div>
          ) : (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-2.5 py-1 text-xs font-bold text-health-safe">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>An toàn với hồ sơ</span>
            </div>
          )}

          {/* Dải giá nổi bật dưới đáy */}
          <div className="mt-auto flex items-baseline justify-between gap-2 border-t border-sand-border/75 pt-3">
            <span className="text-[11px] font-semibold text-sage">
              {mode === 'EAT_OUT' ? 'Ăn / Uống ngoài' : 'Tự nấu / Tự pha'}
            </span>
            <span className="text-base font-black tabular-nums text-forest">{displayPrice}</span>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
