import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CornerDownRight,
  Flag,
  MessageSquare,
  Pencil,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  reviewApi,
  toApiError,
  type DishCardDto,
  type DishReviewItemDto,
  type DishReviewPageResponse,
} from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { StarRating } from './StarRating';

const PAGE_SIZE = 6;

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Vừa xong';
  if (diffMins < 60) return `${diffMins} phút trước`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function AvatarCircle({
  name,
  avatarUrl,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md';
}) {
  const initial = (name || 'U').trim().charAt(0).toUpperCase();
  const dim = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`${dim} shrink-0 rounded-full border border-[var(--review-border)] object-cover`}
      />
    );
  }
  const palette = [
    'bg-[var(--review-orange-bg)] text-[var(--review-orange-ink)]',
    'bg-[var(--review-pink-bg)] text-[var(--review-pink-ink)]',
    'bg-[var(--review-mint-bg)] text-[var(--review-mint-ink)]',
  ];
  const colorClass = palette[initial.charCodeAt(0) % palette.length];
  return (
    <span
      aria-hidden="true"
      className={`${dim} ${colorClass} flex shrink-0 items-center justify-center rounded-full font-black`}
    >
      {initial}
    </span>
  );
}

export interface DishReviewSectionProps {
  dish: DishCardDto;
  onReportReview?: (review: DishReviewItemDto) => void;
  onStatsChange?: (avgRating: number, reviewCount: number) => void;
}

export function DishReviewSection({
  dish,
  onReportReview,
  onStatsChange,
}: DishReviewSectionProps) {
  const { user } = useAuth();

  const [reviewData, setReviewData] = useState<DishReviewPageResponse | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Form đánh giá gốc (tạo mới hoặc chỉnh sửa)
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [editingMyReview, setEditingMyReview] = useState(false);
  const [confirmDeleteMyReview, setConfirmDeleteMyReview] = useState(false);

  // Ô nhập trả lời (Reply 1 cấp)
  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');

  // Sửa / xóa reply của chính chủ
  const [editingReplyId, setEditingReplyId] = useState<number | null>(null);
  const [editingReplyText, setEditingReplyText] = useState('');
  const [replyActionBusyId, setReplyActionBusyId] = useState<number | null>(null);

  const loadReviews = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setLoadError('');
      try {
        const res = await reviewApi.getDishReviews(dish.id, targetPage, PAGE_SIZE);
        setReviewData(res);
        onStatsChange?.(res.avgRating, res.reviewCount);
      } catch (err) {
        setLoadError(toApiError(err).message || 'Không tải được danh sách đánh giá.');
      } finally {
        setLoading(false);
      }
    },
    [dish.id, onStatsChange],
  );

  useEffect(() => {
    setPage(0);
    setEditingMyReview(false);
    setConfirmDeleteMyReview(false);
    setReplyingToId(null);
    setFormNotice('');
    setFormError('');
  }, [dish.id]);

  useEffect(() => {
    void loadReviews(page);
  }, [loadReviews, page]);

  const isDishAuthor = Boolean(user && dish.authorId != null && user.id === dish.authorId);
  const isAdmin = user?.role === 'ADMIN';
  const canWrite = Boolean(user && user.role === 'USER');

  const myRootReview = useMemo(() => {
    if (!user || !reviewData) return null;
    return reviewData.reviews.find((r) => r.userId === user.id && r.parentId === null) ?? null;
  }, [reviewData, user]);

  const avgRating = reviewData?.avgRating ?? Number(dish.avgRating ?? 0);
  const reviewCount = reviewData?.reviewCount ?? Number(dish.reviewCount ?? 0);
  const distribution = reviewData?.ratingDistribution ?? { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 };

  const startEditMyReview = () => {
    if (!myRootReview) return;
    setRating(myRootReview.rating ?? 5);
    setComment(myRootReview.comment);
    setEditingMyReview(true);
    setConfirmDeleteMyReview(false);
    setFormError('');
    setFormNotice('');
  };

  const handleSubmitRootReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormNotice('');

    const trimmed = comment.trim();
    if (rating < 1 || rating > 5) {
      setFormError('Vui lòng chọn từ 1 đến 5 sao.');
      return;
    }
    if (trimmed.length < 5 || trimmed.length > 500) {
      setFormError('Nhận xét cần dài từ 5 đến 500 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingMyReview && myRootReview) {
        await reviewApi.updateDishReview(dish.id, myRootReview.id, { rating, comment: trimmed });
        setFormNotice('Đã cập nhật đánh giá của bạn.');
        setEditingMyReview(false);
      } else {
        await reviewApi.createDishReview(dish.id, { parentId: null, rating, comment: trimmed });
        setFormNotice('Cảm ơn bạn đã gửi đánh giá cho món này!');
        setComment('');
      }
      setPage(0);
      await loadReviews(0);
    } catch (err) {
      setFormError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!myRootReview) return;
    setFormError('');
    setFormNotice('');
    setSubmitting(true);
    try {
      await reviewApi.deleteDishReview(dish.id, myRootReview.id);
      setConfirmDeleteMyReview(false);
      setEditingMyReview(false);
      setComment('');
      setRating(5);
      setFormNotice('Đã xóa đánh giá của bạn.');
      setPage(0);
      await loadReviews(0);
    } catch (err) {
      setFormError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (parentId: number) => {
    setReplyError('');
    const trimmed = replyText.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setReplyError('Nội dung trả lời cần dài từ 5 đến 500 ký tự.');
      return;
    }
    setReplyBusy(true);
    try {
      await reviewApi.createDishReview(dish.id, { parentId, rating: null, comment: trimmed });
      setReplyText('');
      setReplyingToId(null);
      await loadReviews(page);
    } catch (err) {
      setReplyError(toApiError(err).message);
    } finally {
      setReplyBusy(false);
    }
  };

  const handleSaveEditedReply = async (replyId: number) => {
    const trimmed = editingReplyText.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setReplyError('Nội dung trả lời cần dài từ 5 đến 500 ký tự.');
      return;
    }
    setReplyActionBusyId(replyId);
    setReplyError('');
    try {
      await reviewApi.updateDishReview(dish.id, replyId, { rating: null, comment: trimmed });
      setEditingReplyId(null);
      setEditingReplyText('');
      await loadReviews(page);
    } catch (err) {
      setReplyError(toApiError(err).message);
    } finally {
      setReplyActionBusyId(null);
    }
  };

  const handleDeleteReply = async (replyId: number) => {
    setReplyActionBusyId(replyId);
    try {
      await reviewApi.deleteDishReview(dish.id, replyId);
      await loadReviews(page);
    } catch (err) {
      setReplyError(toApiError(err).message);
    } finally {
      setReplyActionBusyId(null);
    }
  };

  return (
    <section
      id="dish-reviews"
      aria-labelledby="dish-reviews-heading"
      className="rounded-[28px] border border-[var(--review-border)] bg-[var(--review-surface)] p-6 text-[var(--review-ink)] shadow-xs transition-colors duration-300 md:p-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--review-border)] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--review-orange-bg)] px-3 py-1 text-xs font-extrabold text-[var(--review-orange-badge-ink)]">
            <MessageSquare className="h-3.5 w-3.5" /> Đánh giá &amp; Thảo luận cộng đồng
          </span>
          <h2 id="dish-reviews-heading" className="font-display mt-2 text-2xl font-black text-[var(--review-ink)] md:text-3xl">
            Mọi người nghĩ gì về {dish.name}?
          </h2>
        </div>
        <StarRating mode="readOnly" compact size="sm" value={avgRating} reviewCount={reviewCount} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.45fr] lg:items-start">
        {/* CỘT TRÁI: Tổng quan điểm số + 5 thanh tiến trình + Form đánh giá */}
        <div className="space-y-5">
          {/* Card tổng quan */}
          <div className="rounded-3xl border border-[var(--review-border)] bg-[var(--review-card)] p-5 shadow-2xs">
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--review-border)]/70 bg-[var(--review-surface)] px-4 py-3 text-center">
                <span className="font-display text-4xl leading-none font-black text-[var(--review-ink)] tabular-nums">
                  {reviewCount > 0 ? avgRating.toFixed(1) : '0.0'}
                </span>
                <span className="mt-1 text-[11px] font-bold text-[var(--review-subtle)]">trên 5.0</span>
              </div>
              <div className="space-y-1">
                <StarRating mode="readOnly" size="md" value={avgRating} />
                <p className="text-xs font-bold text-[var(--review-subtle)]">
                  {reviewCount > 0
                    ? `Dựa trên ${reviewCount} lượt đánh giá thực tế`
                    : 'Hãy là người đầu tiên chấm sao cho món này'}
                </p>
              </div>
            </div>

            {/* 5 thanh tiến trình từ 5 sao -> 1 sao */}
            <div className="mt-5 space-y-2" aria-label="Phân bổ số lượng đánh giá từ 5 đến 1 sao">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = Number(distribution[String(star)] ?? 0);
                const percent = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-2.5 text-xs font-bold text-[var(--review-ink)]">
                    <span className="w-11 shrink-0 text-right tabular-nums">{star} ★</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--review-track)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#FB923C] transition-all duration-300"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <span className="w-9 shrink-0 text-right text-[var(--review-subtle)] tabular-nums">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Khu vực Form theo trạng thái đăng nhập / vai trò / chính chủ */}
          <div className="rounded-3xl border border-[var(--review-border)] bg-[var(--review-card)] p-5 shadow-2xs">
            {!user ? (
              <div className="space-y-3 text-center">
                <p className="text-sm font-bold text-[var(--review-ink)]">
                  Bạn đã thử món này chưa? Chia sẻ cảm nhận cùng cộng đồng Culinova nhé!
                </p>
                <Link
                  to="/login"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#FB923C] px-5 py-2.5 text-sm font-extrabold text-[#292524] shadow-xs transition hover:bg-[#FDBA74]"
                >
                  Đăng nhập để đánh giá món này
                </Link>
              </div>
            ) : isAdmin ? (
              <div className="rounded-2xl border border-[var(--review-border)] bg-[var(--review-surface)] p-4 text-xs leading-relaxed font-semibold text-[var(--review-muted)]">
                Tài khoản Quản trị viên (ADMIN) không gửi đánh giá công khai. Bạn có thể kiểm duyệt ẩn/hiện bình luận tại trang Quản trị.
              </div>
            ) : isDishAuthor ? (
              <div className="flex items-start gap-3 rounded-2xl border border-[#4ADE80]/45 bg-[var(--review-mint-bg)] p-4 text-sm font-semibold text-[var(--review-mint-ink)]">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--review-mint-strong-ink)]" />
                <p>
                  Bạn là tác giả công thức này — hãy trả lời bình luận bên dưới để giải đáp cho mọi người nhé!
                </p>
              </div>
            ) : myRootReview && !editingMyReview ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[var(--review-mint-strong-ink)] uppercase">
                    <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" /> Đánh giá của bạn
                  </span>
                  <StarRating mode="readOnly" size="xs" value={myRootReview.rating ?? 5} />
                </div>
                <p className="rounded-2xl border border-[var(--review-border)]/70 bg-[var(--review-surface)] p-3.5 text-sm leading-relaxed font-medium text-[var(--review-ink)]">
                  {myRootReview.comment}
                </p>

                {formNotice && (
                  <p className="rounded-xl bg-[var(--review-mint-bg)] px-3 py-2 text-xs font-bold text-[var(--review-mint-ink)]">
                    {formNotice}
                  </p>
                )}
                {formError && (
                  <p className="rounded-xl border border-[var(--review-danger-border)] bg-[var(--review-danger-bg)] px-3 py-2 text-xs font-bold text-[var(--review-danger-ink)]">
                    {formError}
                  </p>
                )}

                {!confirmDeleteMyReview ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={startEditMyReview}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FB923C] px-4 py-2 text-xs font-extrabold text-[#292524] transition hover:bg-[#FDBA74]"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Sửa đánh giá của tôi
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteMyReview(true)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F472B6]/60 bg-[var(--review-card)] px-4 py-2 text-xs font-extrabold text-[var(--review-rose-ink)] transition hover:bg-[var(--review-rose-hover)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xóa đánh giá
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 rounded-2xl border border-[#F472B6]/50 bg-[var(--review-rose-surface)] p-3">
                    <p className="text-xs font-bold text-[var(--review-pink-ink)]">
                      Xác nhận xóa đánh giá này? Điểm trung bình của món sẽ được cập nhật lại ngay.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleDeleteMyReview}
                        className="cursor-pointer rounded-full bg-[#E11D48] px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-[#BE123C] disabled:opacity-50"
                      >
                        {submitting ? 'Đang xóa…' : 'Xác nhận xóa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMyReview(false)}
                        className="cursor-pointer rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-3.5 py-1.5 text-xs font-bold text-[var(--review-muted)] hover:text-[var(--review-ink)]"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitRootReview} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-black text-[var(--review-ink)]">
                    {editingMyReview ? 'Chỉnh sửa đánh giá của bạn' : 'Viết đánh giá của bạn'}
                  </h3>
                  {editingMyReview && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMyReview(false);
                        setFormError('');
                      }}
                      className="cursor-pointer text-xs font-bold text-[var(--review-subtle)] hover:text-[var(--review-ink)]"
                    >
                      Hủy sửa
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-extrabold text-[var(--review-muted)] uppercase">
                    Mức độ hài lòng
                  </span>
                  <StarRating
                    mode="interactive"
                    size="md"
                    value={rating}
                    onChange={setRating}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-[var(--review-muted)]">
                    <label htmlFor="dish-review-comment" className="uppercase">
                      Nhận xét chi tiết
                    </label>
                    <span
                      className={`tabular-nums ${
                        comment.trim().length > 500 ? 'text-[var(--review-danger-ink)]' : 'text-[var(--review-subtle)]'
                      }`}
                    >
                      {comment.trim().length}/500
                    </span>
                  </div>
                  <textarea
                    id="dish-review-comment"
                    rows={4}
                    maxLength={500}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Chia sẻ hương vị, chi phí thực tế hoặc mẹo nấu ngon hơn (5–500 ký tự)..."
                    className="review-input w-full rounded-2xl border border-[var(--review-border)] bg-[var(--review-input-bg)] px-4 py-3 text-sm font-medium text-[var(--review-ink)] placeholder:text-[var(--review-placeholder)] outline-none transition focus:border-[#FB923C] focus:ring-2 focus:ring-[#FB923C]/25"
                  />
                </div>

                {formError && (
                  <p className="rounded-xl border border-[var(--review-danger-border)] bg-[var(--review-danger-bg)] px-3 py-2 text-xs font-bold text-[var(--review-danger-ink)]">
                    {formError}
                  </p>
                )}
                {formNotice && (
                  <p className="rounded-xl bg-[var(--review-mint-bg)] px-3 py-2 text-xs font-bold text-[var(--review-mint-ink)]">
                    {formNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FB923C] px-5 py-2.5 text-sm font-extrabold text-[#292524] shadow-xs transition hover:bg-[#FDBA74] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? 'Đang gửi…'
                    : editingMyReview
                      ? 'Lưu thay đổi'
                      : 'Gửi đánh giá'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* CỘT PHẢI: Danh sách bình luận & thảo luận (kèm Reply 1 cấp) */}
        <div className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-3xl border border-[var(--review-border)] bg-[var(--review-card)] p-5"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-3xl border border-[var(--review-danger-border)] bg-[var(--review-danger-bg)] p-5 text-sm font-bold text-[var(--review-danger-ink)]">
              {loadError}
            </div>
          ) : !reviewData || reviewData.reviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--review-border)] bg-[var(--review-card)] px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--review-orange-bg)] text-[#FB923C]">
                <MessageSquare className="h-6 w-6" />
              </span>
              <h3 className="font-display mt-3 text-lg font-black text-[var(--review-ink)]">
                Chưa có bình luận nào
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed font-medium text-[var(--review-subtle)]">
                Hãy để lại đánh giá đầu tiên về hương vị, độ chính xác của chi phí hoặc thời gian chuẩn bị để giúp cộng đồng Culinova chọn món dễ hơn!
              </p>
            </div>
          ) : (
            <>
              {replyError && (
                <p className="rounded-2xl border border-[var(--review-danger-border)] bg-[var(--review-danger-bg)] px-4 py-2.5 text-xs font-bold text-[var(--review-danger-ink)]">
                  {replyError}
                </p>
              )}

              <div className="space-y-4">
                {reviewData.reviews.map((review) => {
                  const isReplyBoxOpen = replyingToId === review.id;
                  return (
                    <article
                      key={review.id}
                      className="rounded-3xl border border-[var(--review-border)] bg-[var(--review-card)] p-5 shadow-2xs"
                    >
                      {/* Header đánh giá gốc */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <AvatarCircle name={review.userName} avatarUrl={review.userAvatarUrl} />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-[var(--review-ink)]">
                                {review.userName}
                              </span>
                              {review.isAuthor && (
                                <span className="rounded-full bg-[var(--review-mint-bg)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--review-mint-ink)]">
                                  Tác giả
                                </span>
                              )}
                              {user && review.userId === user.id && (
                                <span className="rounded-full bg-[var(--review-pink-bg)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--review-pink-ink)]">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <StarRating mode="readOnly" size="xs" value={review.rating ?? 0} />
                              <span className="text-[11px] font-semibold text-[var(--review-subtle)]">
                                • {formatRelativeTime(review.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Nội dung đánh giá gốc */}
                      <p className="mt-3 text-sm leading-relaxed font-medium text-[var(--review-ink)]">
                        {review.comment}
                      </p>

                      {/* Thanh hành động: Trả lời + Báo cáo */}
                      <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-[var(--review-track)] pt-3">
                        {canWrite ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyError('');
                              if (isReplyBoxOpen) {
                                setReplyingToId(null);
                              } else {
                                setReplyingToId(review.id);
                                setReplyText('');
                              }
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--review-surface)] px-3 py-1 text-xs font-extrabold text-[var(--review-ink)] transition hover:bg-[var(--review-orange-bg)] hover:text-[var(--review-orange-ink)]"
                          >
                            <CornerDownRight className="h-3.5 w-3.5 text-[#FB923C]" />
                            {isReplyBoxOpen ? 'Đóng ô trả lời' : 'Trả lời'}
                          </button>
                        ) : !user ? (
                          <Link
                            to="/login"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--review-surface)] px-3 py-1 text-xs font-bold text-[var(--review-subtle)] hover:text-[var(--review-ink)]"
                          >
                            <CornerDownRight className="h-3.5 w-3.5" /> Đăng nhập để trả lời
                          </Link>
                        ) : null}

                        {onReportReview && (
                          <button
                            type="button"
                            onClick={() => onReportReview(review)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--review-subtle)] transition hover:text-[var(--review-rose-ink)]"
                          >
                            <Flag className="h-3.5 w-3.5" /> Báo cáo
                          </button>
                        )}
                      </div>

                      {/* Ô nhập trả lời nhanh ngay bên dưới */}
                      {isReplyBoxOpen && canWrite && (
                        <div className="mt-3 rounded-2xl border border-[#FB923C]/45 bg-[var(--review-surface)] p-3.5">
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={
                              isDishAuthor
                                ? 'Trả lời thắc mắc của mọi người với tư cách tác giả công thức…'
                                : `Trả lời bình luận của ${review.userName} (5–500 ký tự)…`
                            }
                            className="review-input w-full rounded-xl border border-[var(--review-border)] bg-[var(--review-input-bg)] px-3 py-2 text-xs font-medium text-[var(--review-ink)] placeholder:text-[var(--review-placeholder)] outline-none focus:border-[#FB923C] focus:ring-2 focus:ring-[#FB923C]/25"
                          />
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[var(--review-subtle)] tabular-nums">
                              {replyText.trim().length}/500
                            </span>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingToId(null);
                                  setReplyText('');
                                  setReplyError('');
                                }}
                                className="cursor-pointer rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-3 py-1 text-xs font-bold text-[var(--review-muted)] hover:text-[var(--review-ink)]"
                              >
                                Hủy
                              </button>
                              <button
                                type="button"
                                disabled={replyBusy}
                                onClick={() => handleSendReply(review.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FB923C] px-3.5 py-1 text-xs font-extrabold text-[#292524] hover:bg-[#FDBA74] disabled:opacity-50"
                              >
                                <Send className="h-3 w-3" /> {replyBusy ? 'Đang gửi…' : 'Gửi trả lời'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Danh sách Reply con (thụt lề trái với đường kẻ dọc mảnh) */}
                      {review.replies && review.replies.length > 0 && (
                        <div className="mt-4 ml-3 space-y-3 border-l-2 border-[var(--review-border)] pl-4 sm:ml-5">
                          {review.replies.map((reply) => {
                            const isMyReply = Boolean(user && reply.userId === user.id && user.role === 'USER');
                            const isEditingThisReply = editingReplyId === reply.id;

                            return (
                              <div
                                key={reply.id}
                                className={`rounded-2xl p-3.5 ${
                                  reply.isAuthor
                                    ? 'border border-[#4ADE80]/40 bg-[var(--review-mint-bg)]'
                                    : 'border border-[var(--review-border)]/60 bg-[var(--review-surface)]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <AvatarCircle
                                      name={reply.userName}
                                      avatarUrl={reply.userAvatarUrl}
                                      size="sm"
                                    />
                                    <div>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-xs font-extrabold text-[var(--review-ink)]">
                                          {reply.userName}
                                        </span>
                                        {reply.isAuthor && (
                                          <span className="rounded-full bg-[var(--review-mint-bg)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--review-mint-ink)] ring-1 ring-[#4ADE80]/35">
                                            Tác giả
                                          </span>
                                        )}
                                        <span className="text-[11px] font-semibold text-[var(--review-subtle)]">
                                          • {formatRelativeTime(reply.createdAt)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>

                                  {isMyReply && !isEditingThisReply && (
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingReplyId(reply.id);
                                          setEditingReplyText(reply.comment);
                                        }}
                                        className="cursor-pointer text-[11px] font-bold text-[var(--review-subtle)] hover:text-[#FB923C]"
                                      >
                                        Sửa
                                      </button>
                                      <button
                                        type="button"
                                        disabled={replyActionBusyId === reply.id}
                                        onClick={() => handleDeleteReply(reply.id)}
                                        className="cursor-pointer text-[11px] font-bold text-[var(--review-subtle)] hover:text-[var(--review-rose-ink)]"
                                      >
                                        Xóa
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {isEditingThisReply ? (
                                  <div className="mt-2 space-y-2">
                                    <textarea
                                      rows={2}
                                      maxLength={500}
                                      value={editingReplyText}
                                      onChange={(e) => setEditingReplyText(e.target.value)}
                                      className="review-input w-full rounded-xl border border-[var(--review-border)] bg-[var(--review-input-bg)] px-3 py-2 text-xs font-medium text-[var(--review-ink)] outline-none focus:border-[#FB923C] focus:ring-2 focus:ring-[#FB923C]/25"
                                    />
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => setEditingReplyId(null)}
                                        className="cursor-pointer rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-3 py-1 text-[11px] font-bold text-[var(--review-muted)] hover:text-[var(--review-ink)]"
                                      >
                                        Hủy
                                      </button>
                                      <button
                                        type="button"
                                        disabled={replyActionBusyId === reply.id}
                                        onClick={() => handleSaveEditedReply(reply.id)}
                                        className="cursor-pointer rounded-full bg-[#FB923C] px-3 py-1 text-[11px] font-extrabold text-[#292524] hover:bg-[#FDBA74]"
                                      >
                                        Lưu
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="mt-2 text-xs leading-relaxed font-medium text-[var(--review-ink)]">
                                    {reply.comment}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Phân trang */}
              {reviewData.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    disabled={page <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-4 py-2 text-xs font-extrabold text-[var(--review-ink)] transition hover:border-[#FB923C] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Trang trước
                  </button>
                  <span className="text-xs font-bold text-[var(--review-subtle)] tabular-nums">
                    Trang {page + 1} / {reviewData.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page + 1 >= reviewData.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-4 py-2 text-xs font-extrabold text-[var(--review-ink)] transition hover:border-[#FB923C] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Trang sau <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

