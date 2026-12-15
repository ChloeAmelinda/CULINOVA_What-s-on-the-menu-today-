import { useState } from 'react';
import { Star } from 'lucide-react';

const RATING_LABELS: Record<number, string> = {
  1: 'Rất tệ',
  2: 'Tạm ổn',
  3: 'Ngon',
  4: 'Rất ngon',
  5: 'Xuất sắc',
};

const SIZE_CLASS = {
  xs: 'h-3.5 w-3.5',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-7 w-7',
} as const;

export interface StarRatingProps {
  mode?: 'readOnly' | 'interactive';
  value?: number;
  reviewCount?: number;
  compact?: boolean;
  showLabel?: boolean;
  emptyText?: string;
  size?: keyof typeof SIZE_CLASS;
  onChange?: (rating: number) => void;
  className?: string;
}

export function StarRating({
  mode = 'readOnly',
  value = 0,
  reviewCount,
  compact = false,
  showLabel = true,
  emptyText = 'Chưa có đánh giá',
  size = 'sm',
  onChange,
  className = '',
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number>(0);

  const safeValue = Number.isFinite(value) ? Math.max(0, Math.min(5, value)) : 0;
  const starSize = SIZE_CLASS[size];

  if (mode === 'interactive') {
    const activeRating = hovered || Math.round(safeValue);
    const activeLabel = activeRating > 0 ? RATING_LABELS[activeRating] : 'Chọn số sao';

    return (
      <div className={`inline-flex flex-wrap items-center gap-2.5 ${className}`}>
        <div
          role="radiogroup"
          aria-label="Chọn mức đánh giá từ 1 đến 5 sao"
          className="inline-flex items-center gap-1"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= activeRating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={Math.round(safeValue) === star}
                aria-label={`${star} sao - ${RATING_LABELS[star]}`}
                onMouseEnter={() => setHovered(star)}
                onFocus={() => setHovered(star)}
                onBlur={() => setHovered(0)}
                onClick={() => onChange?.(star)}
                className="cursor-pointer rounded-full p-1 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FB923C]"
              >
                <Star
                  className={`${starSize} transition-colors duration-150 ${
                    filled
                      ? 'fill-[#F59E0B] text-[#F59E0B]'
                      : 'fill-transparent text-[var(--review-star-empty)] hover:text-[#F59E0B]'
                  }`}
                />
              </button>
            );
          })}
        </div>
        {showLabel && (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold transition-colors ${
              activeRating > 0
                ? 'bg-[var(--review-amber-bg)] text-[var(--review-amber-ink)]'
                : 'bg-[var(--review-track)] text-[var(--review-subtle)]'
            }`}
          >
            {activeLabel}
          </span>
        )}
      </div>
    );
  }

  // Chế độ readOnly gọn (VD: ★ 4.8 (24) hoặc "Chưa có đánh giá")
  if (compact) {
    const hasReviews = (reviewCount ?? 0) > 0 && safeValue > 0;
    if (!hasReviews) {
      return (
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold text-[var(--review-subtle)] ${className}`}
        >
          <Star className={`${starSize} text-[var(--review-star-empty)]`} aria-hidden="true" />
          <span>{emptyText}</span>
        </span>
      );
    }

    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-extrabold text-[var(--review-ink)] tabular-nums ${className}`}
        aria-label={`Đánh giá ${safeValue.toFixed(1)} trên 5 sao từ ${reviewCount} lượt đánh giá`}
      >
        <Star className={`${starSize} fill-[#F59E0B] text-[#F59E0B]`} aria-hidden="true" />
        <span>{safeValue.toFixed(1)}</span>
        {reviewCount != null && (
          <span className="font-semibold text-[var(--review-subtle)]">({reviewCount})</span>
        )}
      </span>
    );
  }

  // Chế độ readOnly 5 sao đầy đủ
  const roundedStars = Math.round(safeValue);
  return (
    <div
      className={`inline-flex items-center gap-1.5 ${className}`}
      aria-label={
        reviewCount != null && reviewCount === 0
          ? emptyText
          : `Đánh giá ${safeValue.toFixed(1)} trên 5 sao`
      }
    >
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            aria-hidden="true"
            className={`${starSize} ${
              star <= roundedStars
                ? 'fill-[#F59E0B] text-[#F59E0B]'
                : 'fill-transparent text-[var(--review-star-empty)]'
            }`}
          />
        ))}
      </div>
      {reviewCount != null && (
        <span className="text-xs font-extrabold text-[var(--review-ink)] tabular-nums">
          {reviewCount > 0 ? (
            <>
              {safeValue.toFixed(1)}{' '}
              <span className="font-semibold text-[var(--review-subtle)]">({reviewCount})</span>
            </>
          ) : (
            <span className="font-semibold text-[var(--review-subtle)]">{emptyText}</span>
          )}
        </span>
      )}
    </div>
  );
}
