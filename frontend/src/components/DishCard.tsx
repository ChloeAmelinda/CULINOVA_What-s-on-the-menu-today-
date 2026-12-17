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

  const displayPrice =
    mode === 'EAT_OUT' && dish.eatOutMinPriceVnd != null
      ? dish.eatOutMaxPriceVnd != null && dish.eatOutMaxPriceVnd !== dish.eatOutMinPriceVnd
        ? `${formatVnd(dish.eatOutMinPriceVnd)} – ${formatVnd(dish.eatOutMaxPriceVnd)}`
        : formatVnd(dish.eatOutMinPriceVnd)
      : formatVnd(dish.estimatedCookPriceVnd ?? dish.eatOutMinPriceVnd);

  const badgeText = blocked ? 'Dị ứng' : dish.representative ? 'Nổi bật' : (dish.estimatedCookPriceVnd ?? 999999) <= 25000 ? 'Tiết kiệm' : 'An toàn';

  if (variant === 'showcase') {
    const avgRating = Number(dish.avgRating ?? 0);
    const reviewCount = Number(dish.reviewCount ?? 0);
    return (
      <Link
        to={`/dishes/${dish.id}`}
        className="group flex w-52 shrink-0 flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
      >
        <motion.div
          whileHover={shouldReduceMotion ? undefined : { y: -4 }}
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="flex w-full flex-col items-center"
        >
          {/* Idle: cắt tròn gọn sát món ăn (composite scale, zero CLS); Hover/Focus: mở full khung ảnh vuông + hiện giá + pill Xem công thức */}
          <div className="relative flex h-52 w-52 items-center justify-center">
            <div
              className={`relative flex h-52 w-52 scale-[0.85] items-center justify-center overflow-hidden rounded-[104px] bg-cream shadow-[0_14px_24px_-8px_rgba(20,67,61,0.22)] transition-[transform,border-radius,background-color,box-shadow] duration-300 ease-out group-hover:scale-100 group-hover:rounded-2xl group-hover:shadow-xl group-focus-visible:scale-100 group-focus-visible:rounded-2xl group-focus-visible:shadow-xl motion-reduce:transition-none ${pickHoverBg(dish)}`}
            >
              {dish.imageUrl ? (
                <img
                  src={dish.imageUrl}
                  alt={dish.name}
                  loading="lazy"
                  className={`h-full w-full scale-100 object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}
                />
              ) : (
                <span className={`text-7xl transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none ${blocked ? 'opacity-50 grayscale' : ''}`}>
                  {pickEmoji(dish)}
                </span>
              )}

              {/* Giá tiền: luôn hiện gọn trên mobile cảm ứng, và nổi lên khi hover/focus trên desktop */}
              <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-black text-forest opacity-100 shadow-md transition-[transform,opacity] duration-200 md:-translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100 motion-reduce:transition-none">
                {displayPrice}
              </span>

              {/* Nút Pill CTA dưới đáy ảnh: chỉ hiển thị khi hover/focus */}
              <span className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-3 rounded-full bg-forest px-3 py-2 text-center text-xs font-extrabold text-white opacity-0 shadow-lg transition-[transform,opacity] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
                {blocked ? 'Xem món thay thế' : 'Xem công thức'}
              </span>
            </div>

            {/* Tem răng cưa xanh lục góc trên phải giống Olipop "Sale" */}
            <span
              className={`stamp pointer-events-none absolute top-1 right-1 z-10 flex h-13 w-13 rotate-12 items-center justify-center p-1 text-center text-[10px] leading-tight font-extrabold text-white shadow-sm transition-transform duration-200 group-hover:rotate-0 group-focus-visible:rotate-0 motion-reduce:transition-none ${
                blocked ? 'bg-health-danger' : 'bg-badge-teal'
              }`}
            >
              {badgeText}
            </span>
          </div>

          {/* Tên món, đánh giá sao gọn ngay dưới tên món & dòng phụ ngắn */}
          <div className="mt-3 flex flex-col items-center gap-1 px-1">
            <h3 title={dish.name} className="font-display line-clamp-1 text-base leading-snug font-black text-forest transition-colors duration-200">
              {dish.name}
            </h3>
            <StarRating mode="readOnly" compact size="xs" value={avgRating} reviewCount={reviewCount} />
            <span className="text-[11px] font-bold text-sage">
              {dish.itemType === 'DRINK' ? 'Đồ uống' : `Món ${CUISINE_LABEL[dish.cuisineType] ?? dish.cuisineType}`}
              {dish.prepTimeMins != null ? ` • ${dish.prepTimeMins} phút` : ''}
              {warn ? ' • Lưu ý bệnh lý' : ''}
            </span>
          </div>
        </motion.div>
      </Link>
    );
  }

  return (
    <Link
      to={`/dishes/${dish.id}`}
      className={`group relative flex rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${compact ? 'w-64 shrink-0' : 'w-full'}`}
    >
      <motion.div
        whileHover={shouldReduceMotion ? undefined : { y: -4 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        className="flex w-full flex-col overflow-hidden rounded-2xl border border-sand-border bg-white shadow-2xs transition-[box-shadow,border-color,background-color] duration-200 group-hover:border-forest/35 group-hover:shadow-lg group-focus-visible:shadow-lg motion-reduce:transition-none"
      >
        {/* Khung ảnh thật chuẩn Olipop + tem răng cưa + nút pill hover nằm gọn bên trong */}
        <div className={`relative flex h-48 items-center justify-center overflow-hidden bg-cream transition-colors duration-300 motion-reduce:transition-none ${pickHoverBg(dish)}`}>
          {dish.imageUrl ? (
            <img
              src={dish.imageUrl}
              alt={dish.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}
            />
          ) : (
            <span className={`text-6xl transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${blocked ? 'opacity-50 grayscale' : ''}`}>
              {pickEmoji(dish)}
            </span>
          )}
          <span
            className={`stamp absolute top-3 right-3 flex h-14 w-14 rotate-12 items-center justify-center p-1 text-center text-[11px] leading-tight font-extrabold text-white shadow-sm transition-transform duration-200 group-hover:rotate-0 group-focus-visible:rotate-0 motion-reduce:transition-none ${
              blocked ? 'bg-health-danger' : 'bg-badge-teal'
            }`}
          >
            {badgeText}
          </span>
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-extrabold text-forest shadow-2xs">
              <CategorySticker type={dish.itemType} className="h-3.5 w-3.5" />
              {dish.itemType === 'DRINK' ? 'Đồ uống' : 'Món ăn'}
            </span>
            <span className="rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-sage shadow-2xs">
              {CUISINE_LABEL[dish.cuisineType] ?? dish.cuisineType}
            </span>
          </div>

          <span className="pointer-events-none absolute inset-x-3 bottom-2.5 translate-y-4 rounded-full bg-forest px-4 py-2 text-center text-xs font-extrabold text-white opacity-0 shadow-lg transition-[transform,opacity] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none">
            {blocked ? 'Xem cảnh báo & món thay thế' : 'Xem công thức & Shopping List'}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 title={dish.name} className="font-display line-clamp-1 text-lg leading-snug font-black text-forest">
            {dish.name}
          </h3>
          <StarRating
            mode="readOnly"
            compact
            size="xs"
            value={Number(dish.avgRating ?? 0)}
            reviewCount={Number(dish.reviewCount ?? 0)}
          />
          <div className="flex items-center gap-3 text-xs text-sage">
            {dish.prepTimeMins != null && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {dish.prepTimeMins} phút
              </span>
            )}
            <span className="truncate">bởi {dish.authorName}</span>
          </div>

          {/* Đèn sức khỏe chuẩn SRS (BR-04 / BR-08) */}
          {blocked ? (
            <div className="inline-flex items-start gap-1.5 rounded-xl border border-health-danger-border bg-health-danger-bg px-2.5 py-1.5 text-xs font-bold text-health-danger">
              <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Chứa chất dị ứng: {dish.allergenWarnings.map((w) => `${w.tagName} (${w.matchedIngredients.join(', ')})`).join('; ')}
              </span>
            </div>
          ) : warn ? (
            <div className="inline-flex items-start gap-1.5 rounded-xl border border-health-warn-border bg-health-warn-bg px-2.5 py-1.5 text-xs font-bold text-health-warn">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Lưu ý {dish.conditionWarnings.map((w) => w.tagName).join(', ')} ({dish.conditionWarnings.flatMap((w) => w.matchedIngredients).slice(0, 2).join(', ')})
              </span>
            </div>
          ) : (
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-2.5 py-1 text-xs font-bold text-health-safe">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>An toàn với hồ sơ</span>
            </div>
          )}

          <div className="mt-auto pt-2">
            <p className="text-[11px] font-semibold text-sage">{mode === 'EAT_OUT' ? 'Ăn / Uống ngoài' : 'Tự nấu / Tự pha'}</p>
            <p className="text-lg font-extrabold text-forest">{displayPrice}</p>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
