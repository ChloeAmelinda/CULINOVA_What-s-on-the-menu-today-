import { useEffect, useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { reviewApi, toApiError, type SiteReviewItemDto } from '../api/client';
import { StarRating } from './StarRating';

const SITE_REVIEW_TAGS = [
  'Tiết kiệm ngân sách',
  'Lọc dị ứng chuẩn',
  'Vòng quay thú vị',
  'Giao diện đẹp',
  'Dễ sử dụng',
] as const;

const SITE_REVIEWS_UPDATED_EVENT = 'culinova:site-reviews-updated';

export interface SiteReviewModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (review: SiteReviewItemDto) => void;
}

export function SiteReviewModal({ open, onClose, onSaved }: SiteReviewModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Tiết kiệm ngân sách']);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleClose = () => {
    setError('');
    setSuccessMsg('');
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setError('');
        setSuccessMsg('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (rating < 1 || rating > 5) {
      setError('Vui lòng chọn từ 1 đến 5 sao.');
      return;
    }

    setSaving(true);
    try {
      const saved = await reviewApi.upsertSiteReview({
        rating,
        tags: selectedTags,
        comment: comment.trim() || undefined,
      });
      setSuccessMsg('Cảm ơn bạn đã gửi đánh giá! Góp ý của bạn đã được lưu.');
      window.dispatchEvent(new CustomEvent(SITE_REVIEWS_UPDATED_EVENT));
      onSaved?.(saved);
      setTimeout(() => {
        handleClose();
      }, 950);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-review-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-[var(--review-border)] bg-[var(--review-card)] p-6 text-[var(--review-ink)] shadow-2xl transition-colors duration-300 sm:p-7">
        {/* Dải trang trí ấm áp đầu modal */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#FB923C] via-[#F472B6] to-[#4ADE80]"
        />

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--review-orange-bg)] px-3 py-1 text-[11px] font-extrabold text-[var(--review-orange-badge-ink)]">
              <Sparkles className="h-3.5 w-3.5" /> Trải nghiệm cùng Culinova
            </span>
            <h3
              id="site-review-modal-title"
              className="font-display mt-2 text-2xl font-black text-[var(--review-ink)]"
            >
              Đánh giá Culinova
            </h3>
            <p className="mt-0.5 text-xs font-medium text-[var(--review-subtle)]">
              Ý kiến của bạn giúp chúng mình tối ưu gợi ý món ngon &amp; lọc dị ứng chuẩn hơn mỗi ngày.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng hộp thoại đánh giá"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--review-border)] bg-[var(--review-surface)] text-[var(--review-muted)] transition hover:border-[#FB923C] hover:text-[var(--review-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Chọn 1–5 sao */}
          <div className="rounded-2xl border border-[var(--review-border)] bg-[var(--review-surface)] p-4">
            <span className="mb-2 block text-xs font-extrabold tracking-wide text-[var(--review-muted)] uppercase">
              Mức độ hài lòng chung
            </span>
            <StarRating mode="interactive" size="lg" value={rating} onChange={setRating} />
          </div>

          {/* Chip gợi ý nhanh */}
          <div>
            <span className="mb-2 block text-xs font-extrabold tracking-wide text-[var(--review-muted)] uppercase">
              Điều bạn thích nhất (chọn nhiều mục)
            </span>
            <div className="flex flex-wrap gap-2">
              {SITE_REVIEW_TAGS.map((tag, idx) => {
                const active = selectedTags.includes(tag);
                const activeStyle =
                  idx % 3 === 0
                    ? 'border-[#FB923C] bg-[var(--review-orange-bg)] text-[var(--review-orange-ink)]'
                    : idx % 3 === 1
                      ? 'border-[#F472B6] bg-[var(--review-pink-bg)] text-[var(--review-pink-ink)]'
                      : 'border-[#4ADE80] bg-[var(--review-mint-bg)] text-[var(--review-mint-ink)]';

                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? activeStyle
                        : 'border-[var(--review-border)] bg-[var(--review-surface)] text-[var(--review-muted)] hover:border-[#FB923C]/60 hover:text-[var(--review-ink)]'
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ô góp ý thêm */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[var(--review-muted)]">
              <label htmlFor="site-review-comment" className="uppercase">
                Góp ý thêm (tùy chọn)
              </label>
              <span className="text-[var(--review-subtle)] tabular-nums">{comment.length}/1000</span>
            </div>
            <textarea
              id="site-review-comment"
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Bạn muốn Culinova bổ sung thêm món ăn, tính năng hay cải thiện điều gì?"
              className="review-input w-full rounded-2xl border border-[var(--review-border)] bg-[var(--review-input-bg)] px-4 py-3 text-sm font-medium text-[var(--review-ink)] placeholder:text-[var(--review-placeholder)] outline-none transition focus:border-[#FB923C] focus:ring-2 focus:ring-[#FB923C]/25"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-[var(--review-danger-border)] bg-[var(--review-danger-bg)] px-3.5 py-2 text-xs font-bold text-[var(--review-danger-ink)]">
              {error}
            </p>
          )}
          {successMsg && (
            <p className="rounded-xl bg-[var(--review-mint-bg)] px-3.5 py-2 text-xs font-bold text-[var(--review-mint-ink)]">
              {successMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer rounded-full border border-[var(--review-border)] bg-[var(--review-surface)] px-4 py-2.5 text-sm font-bold text-[var(--review-muted)] transition hover:text-[var(--review-ink)]"
            >
              Để sau
            </button>
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-full bg-[#FB923C] px-6 py-2.5 text-sm font-extrabold text-[#292524] shadow-xs transition hover:bg-[#FDBA74] disabled:opacity-50"
            >
              {saving ? 'Đang lưu…' : 'Lưu đánh giá'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
