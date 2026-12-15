import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Quote, Sparkles, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { reviewApi, type SiteReviewsResponse } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { SiteReviewModal } from './SiteReviewModal';
import { StarRating } from './StarRating';

const SITE_REVIEWS_UPDATED_EVENT = 'culinova:site-reviews-updated';

const CARD_ACCENTS = [
  {
    border: 'border-[#FB923C]/40',
    chipBg: 'bg-[var(--review-orange-bg)] text-[var(--review-orange-ink)]',
    avatarBg: 'bg-[var(--review-orange-bg)] text-[var(--review-orange-ink)]',
    quoteColor: 'text-[#FB923C]/35',
  },
  {
    border: 'border-[#F472B6]/40',
    chipBg: 'bg-[var(--review-pink-bg)] text-[var(--review-pink-ink)]',
    avatarBg: 'bg-[var(--review-pink-bg)] text-[var(--review-pink-ink)]',
    quoteColor: 'text-[#F472B6]/35',
  },
  {
    border: 'border-[#4ADE80]/45',
    chipBg: 'bg-[var(--review-mint-bg)] text-[var(--review-mint-ink)]',
    avatarBg: 'bg-[var(--review-mint-bg)] text-[var(--review-mint-ink)]',
    quoteColor: 'text-[#4ADE80]/40',
  },
] as const;

export function SiteReviewSection() {
  const shouldReduceMotion = useReducedMotion();
  const { user } = useAuth();
  const [data, setData] = useState<SiteReviewsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchReviews = () => {
      reviewApi
        .getSiteReviews()
        .then((res) => {
          if (active) setData(res);
        })
        .catch(() => {
          // Nếu backend chưa chạy hoặc chưa migrate, giữ trạng thái rỗng an toàn
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    fetchReviews();
    window.addEventListener(SITE_REVIEWS_UPDATED_EVENT, fetchReviews);
    return () => {
      active = false;
      window.removeEventListener(SITE_REVIEWS_UPDATED_EVENT, fetchReviews);
    };
  }, []);

  const avgRating = Number(data?.avgRating ?? 0);
  const totalReviews = Number(data?.totalReviews ?? 0);
  const featured = (data?.featuredReviews ?? []).slice(0, 3);
  const canRateSite = Boolean(user && user.role === 'USER');

  return (
    <section
      id="danh-gia-cong-dong"
      aria-labelledby="site-reviews-heading"
      className="border-t border-[var(--review-border)] bg-[var(--review-surface)] py-14 text-[var(--review-ink)] transition-colors duration-300"
    >
      <div className="mx-auto max-w-6xl px-4">
        {/* Header + Điểm hài lòng trung bình */}
        <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-[var(--review-border)] bg-[var(--review-card)] p-6 shadow-2xs sm:p-8 md:flex-row md:items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--review-pink-bg)] px-3 py-1 text-xs font-extrabold text-[var(--review-pink-ink)]">
              <Heart className="h-3.5 w-3.5 fill-[#F472B6] text-[#F472B6]" /> Cộng đồng yêu bếp tin dùng
            </span>
            <h2
              id="site-reviews-heading"
              className="font-display text-3xl font-black tracking-tight text-[var(--review-ink)] md:text-4xl"
            >
              Mọi người nói gì về Culinova?
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--review-muted)]">
              Cảm nhận thực tế từ những người dùng ăn ngon đúng gu, tiết kiệm ngân sách và an tâm lọc dị ứng mỗi ngày.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-[var(--review-border)] bg-[var(--review-surface)] px-5 py-4">
            <div className="text-center">
              <p className="font-display text-4xl leading-none font-black text-[var(--review-ink)] tabular-nums">
                {totalReviews > 0 ? avgRating.toFixed(1) : '5.0'}
              </p>
              <p className="mt-1 text-[11px] font-bold text-[var(--review-subtle)]">điểm hài lòng</p>
            </div>
            <div className="h-10 w-px bg-[var(--review-border)]" aria-hidden="true" />
            <div className="space-y-1">
              <StarRating mode="readOnly" size="sm" value={totalReviews > 0 ? avgRating : 5} />
              <p className="text-xs font-bold text-[var(--review-muted)] tabular-nums">
                {totalReviews > 0
                  ? `${totalReviews} lượt đánh giá cộng đồng`
                  : 'Đang chờ những đánh giá đầu tiên'}
              </p>
              {canRateSite ? (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FB923C] px-3 py-1 text-[11px] font-extrabold text-[#292524] transition hover:bg-[#FDBA74]"
                >
                  <Star className="h-3 w-3 fill-[#292524]" /> Gửi đánh giá của bạn
                </button>
              ) : !user ? (
                <Link
                  to="/login"
                  className="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--review-border)] bg-[var(--review-card)] px-3 py-1 text-[11px] font-extrabold text-[var(--review-ink)] transition hover:border-[#FB923C]"
                >
                  <Star className="h-3 w-3 text-[#F59E0B]" /> Đăng nhập để đánh giá
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Lưới 3 thẻ đánh giá nổi bật (is_featured = true) */}
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {loading ? (
            [0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-[26px] border border-[var(--review-border)] bg-[var(--review-card)] p-6"
              />
            ))
          ) : featured.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--review-border)] bg-[var(--review-card)] px-6 py-10 text-center">
              <Sparkles className="h-7 w-7 text-[#FB923C]" />
              <p className="font-display mt-2 text-lg font-black text-[var(--review-ink)]">
                Chưa có đánh giá nổi bật được ghim
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--review-subtle)]">
                Hãy chia sẻ trải nghiệm của bạn qua nút &ldquo;⭐ Đánh giá Culinova&rdquo; ở thanh chân trang!
              </p>
            </div>
          ) : (
            featured.map((item, idx) => {
              const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];
              const initial = (item.userName || 'U').trim().charAt(0).toUpperCase();

              return (
                <motion.article
                  key={item.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.35, delay: shouldReduceMotion ? 0 : idx * 0.08 }}
                  className={`relative flex flex-col justify-between rounded-[26px] border ${accent.border} bg-[var(--review-card)] p-6 shadow-2xs transition-shadow hover:shadow-md`}
                >
                  <Quote
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-5 right-5 h-8 w-8 ${accent.quoteColor}`}
                  />

                  <div className="space-y-3">
                    <StarRating mode="readOnly" size="sm" value={item.rating} />

                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${accent.chipBg}`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-sm leading-relaxed font-medium text-[var(--review-ink)]">
                      &ldquo;{item.comment || 'Trải nghiệm tuyệt vời cùng Culinova!'}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-3 border-t border-[var(--review-track)] pt-4">
                    {item.userAvatarUrl ? (
                      <img
                        src={item.userAvatarUrl}
                        alt={item.userName}
                        className="h-9 w-9 rounded-full border border-[var(--review-border)] object-cover"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-black ${accent.avatarBg}`}
                      >
                        {initial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[var(--review-ink)]">{item.userName}</p>
                      <p className="text-[11px] font-semibold text-[var(--review-subtle)]">Thành viên Culinova</p>
                    </div>
                  </div>
                </motion.article>
              );
            })
          )}
        </div>
      </div>

      <SiteReviewModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}
