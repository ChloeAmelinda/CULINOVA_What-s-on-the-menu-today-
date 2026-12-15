import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Flag,
  Info,
  MapPin,
  ShieldCheck,
  ShoppingBasket,
  Square,
  Store,
  Utensils,
} from 'lucide-react';
import {
  dishApi,
  reportApi,
  toApiError,
  type DishDetailResponse,
  type DishReviewItemDto,
  type ReportReason,
  type ShoppingListResponse,
} from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { DishCard } from '../components/DishCard';
import { DishReviewSection } from '../components/DishReviewSection';
import { StarRating } from '../components/StarRating';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

export function DishDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currency, formatVnd, pppDisclaimer } = useCurrency();
  const { allergyTagIds, conditionTagIds, loading: profileLoading } = useHealthProfile();

  const [data, setData] = useState<DishDetailResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'COOK' | 'EAT_OUT'>('COOK');
  const [ownedIds, setOwnedIds] = useState<number[]>([]);
  const [shoppingList, setShoppingList] = useState<ShoppingListResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal Báo cáo vi phạm (US-09 & WF-02B)
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('WRONG_PRICE');
  const [reportDesc, setReportDesc] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportMsg, setReportMsg] = useState('');
  const [reportErr, setReportErr] = useState('');

  const handleReviewStatsChange = useCallback((avgRating: number, reviewCount: number) => {
    setData((prev) => {
      if (!prev) return prev;
      if (prev.dish.avgRating === avgRating && prev.dish.reviewCount === reviewCount) return prev;
      return { ...prev, dish: { ...prev.dish, avgRating, reviewCount } };
    });
  }, []);

  const handleReportReview = useCallback(
    (review: DishReviewItemDto) => {
      if (!user) {
        navigate('/login');
        return;
      }
      if (user.role !== 'USER') return;
      setReportReason('SPAM');
      setReportDesc(`Báo cáo bình luận #${review.id} của ${review.userName}: "${review.comment.slice(0, 120)}"`);
      setReportErr('');
      setShowReportModal(true);
    },
    [navigate, user],
  );

  const submitReport = async () => {
    if (!data) return;
    setReportErr('');
    setReportBusy(true);
    try {
      await reportApi.submit({ dishId: data.dish.id, reason: reportReason, description: reportDesc.trim() || undefined });
      setReportMsg('Cảm ơn bạn! Báo cáo vi phạm đã được gửi tới hàng đợi Admin kiểm tra.');
      setReportDesc('');
      setShowReportModal(false);
    } catch (e) {
      setReportErr(toApiError(e).message);
    } finally {
      setReportBusy(false);
    }
  };

  useEffect(() => {
    if (!id || profileLoading) return;
    setLoading(true);
    setError('');
    setOwnedIds([]);
    setShoppingList(null);
    dishApi
      .detail(id, allergyTagIds, conditionTagIds)
      .then((res) => {
        setData(res);
        setActiveTab(res.dish.mode === 'EAT_OUT' ? 'EAT_OUT' : 'COOK');
      })
      .catch(() => setError('Không tìm thấy món ăn hoặc đồ uống này.'))
      .finally(() => setLoading(false));
  }, [id, allergyTagIds, conditionTagIds, profileLoading]);

  // BR-02: Gọi API POST /api/v1/dishes/{id}/shopping-list mỗi khi tick/bỏ tick nguyên liệu có sẵn
  useEffect(() => {
    if (!id || !data) return;
    let cancelled = false;
    dishApi
      .shoppingList(id, ownedIds)
      .then((res) => {
        if (!cancelled) setShoppingList(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, data, ownedIds]);

  const toggleOwned = (ingId: number) => {
    setOwnedIds((prev) => (prev.includes(ingId) ? prev.filter((x) => x !== ingId) : [...prev, ingId]));
  };

  const handleCopyShoppingList = async () => {
    if (!shoppingList) return;
    try {
      await navigator.clipboard.writeText(shoppingList.copyText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback textarea copy cho trình duyệt cũ
      const ta = document.createElement('textarea');
      ta.value = shoppingList.copyText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[28px] border border-sand-border bg-white p-10 text-center text-sm font-semibold text-sage">
        Đang tải chi tiết món…
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-extrabold text-forest hover:text-crimson">
          <ArrowLeft className="h-4 w-4" /> Quay lại thực đơn
        </Link>
        <div className="rounded-[28px] border border-health-danger-border bg-health-danger-bg p-6 text-sm font-bold text-health-danger">
          {error || 'Không tìm thấy dữ liệu.'}
        </div>
      </div>
    );
  }

  const { dish } = data;
  const isDrink = dish.itemType === 'DRINK';
  const cookLabel = isDrink ? 'Tự pha chế' : 'Tự nấu';
  const eatOutLabel = isDrink ? 'Mua / Uống ngoài' : 'Đi ăn ngoài';

  // Optimistic fallback trước khi response API trả về (~10ms)
  const totalCostVnd =
    shoppingList?.totalCostVnd ??
    data.ingredients
      .filter((i) => !ownedIds.includes(i.ingredientId))
      .reduce((sum, i) => sum + Number(i.estimatedPriceVnd), 0);
  const savedCostVnd =
    shoppingList?.savedCostVnd ??
    data.ingredients
      .filter((i) => ownedIds.includes(i.ingredientId))
      .reduce((sum, i) => sum + Number(i.estimatedPriceVnd), 0);
  const toBuyCount =
    shoppingList?.totalItemsToBuy ?? data.ingredients.filter((i) => !ownedIds.includes(i.ingredientId)).length;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    dish.name + (isDrink ? ' quán gần đây' : ' quán ăn gần đây'),
  )}`;

  return (
    <section className="space-y-6">
      <Link to="/explore" className="inline-flex items-center gap-1.5 text-sm font-extrabold text-forest hover:text-crimson">
        <ArrowLeft className="h-4 w-4" /> Quay lại thực đơn
      </Link>

      {/* BR-08: Banner Cảnh báo đỏ nổi bật + 2-3 món thay thế an toàn */}
      {data.allergyBlocked && (
        <div role="alert" className="rounded-[28px] border-2 border-health-danger bg-health-danger-bg p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-health-danger text-white">
              <Ban className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-extrabold tracking-wide text-health-danger uppercase">
                Cảnh báo dị ứng nguy hiểm (BR-08)
              </p>
              <h2 className="font-display text-2xl font-black text-health-danger">
                Món này chứa thành phần thuộc Hồ sơ dị ứng của bạn!
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm font-semibold text-health-danger">
                {dish.allergenWarnings.map((w) => (
                  <li key={w.tagId}>
                    <b>{w.tagName}</b> — nguyên liệu: <u>{w.matchedIngredients.join(', ')}</u> ({w.warningMessage})
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {data.alternatives.length > 0 && (
            <div className="mt-5 border-t border-health-danger-border pt-5">
              <h3 className="mb-3 text-sm font-extrabold text-forest">
                ✨ Gợi ý {data.alternatives.length} lựa chọn thay thế an toàn cùng phân loại &amp; mức giá tương đương:
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.alternatives.map((alt) => (
                  <DishCard key={alt.id} dish={alt} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cảnh báo mềm bệnh lý (BR-04) */}
      {dish.conditionWarnings.length > 0 && (
        <div className="rounded-[28px] border border-health-warn-border bg-health-warn-bg p-5 text-health-warn">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <h3 className="font-extrabold">Lưu ý cho bệnh lý nền của bạn:</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm font-medium">
                {dish.conditionWarnings.map((w) => (
                  <li key={w.tagId}>
                    <b>{w.tagName}</b> ({w.matchedIngredients.join(', ')}): {w.warningMessage}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Card chính WF-02B */}
      <div className="rounded-[28px] border border-sand-border bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-sand-border pb-6">
          <div className="flex flex-wrap items-start gap-4">
            {dish.imageUrl && (
              <img
                src={dish.imageUrl}
                alt={dish.name}
                className="h-24 w-24 rounded-2xl border border-sand-border object-cover sm:h-28 sm:w-28"
              />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-lime-pop px-3 py-0.5 text-xs font-extrabold text-forest">
                  {isDrink ? '🧋 Đồ uống' : '🍽️ Món ăn'}
                </span>
                {!data.allergyBlocked && dish.conditionWarnings.length === 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-health-safe-border bg-health-safe-bg px-3 py-0.5 text-xs font-extrabold text-health-safe">
                    <ShieldCheck className="h-3.5 w-3.5" /> An toàn với hồ sơ sức khỏe
                  </span>
                )}
              </div>
              <h1 className="font-display mt-2 text-3xl font-black text-forest md:text-4xl">{dish.name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-sage">
                <a href="#dish-reviews" className="hover:opacity-80">
                  <StarRating
                    mode="readOnly"
                    compact
                    size="sm"
                    value={Number(dish.avgRating ?? 0)}
                    reviewCount={Number(dish.reviewCount ?? 0)}
                  />
                </a>
                <span>
                  • Tác giả: <strong className="text-forest">{dish.authorName}</strong>
                </span>
                {dish.prepTimeMins != null && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {dish.prepTimeMins} phút
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Chuyển đổi chế độ Tự làm / Ăn ngoài */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('COOK')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
                activeTab === 'COOK'
                  ? 'bg-forest text-white'
                  : 'border border-sand-border bg-cream text-forest hover:bg-pop-mint'
              }`}
            >
              <Utensils className="h-4 w-4" /> {cookLabel}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('EAT_OUT')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
                activeTab === 'EAT_OUT'
                  ? 'bg-crimson text-white'
                  : 'border border-sand-border bg-cream text-forest hover:bg-pop-peach'
              }`}
            >
              <Store className="h-4 w-4" /> {eatOutLabel}
            </button>
          </div>
        </div>

        {/* TAB 1: TỰ NẤU / TỰ PHA CHẾ + SHOPPING LIST BR-02 */}
        {activeTab === 'COOK' ? (
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-black text-forest">
                  Nguyên liệu (tick nếu đã có sẵn)
                </h2>
                {ownedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOwnedIds([])}
                    className="text-xs font-extrabold text-crimson hover:underline"
                  >
                    Bỏ chọn tất cả
                  </button>
                )}
              </div>

              <ul className="space-y-2">
                {data.ingredients.map((ing) => {
                  const owned = ownedIds.includes(ing.ingredientId);
                  return (
                    <li key={ing.id}>
                      <button
                        type="button"
                        onClick={() => toggleOwned(ing.ingredientId)}
                        className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                          owned
                            ? 'border-sand-border bg-cream/60 text-sage line-through'
                            : 'border-sand-border bg-white text-forest hover:border-forest'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 font-bold">
                          {owned ? (
                            <CheckSquare className="h-4 w-4 shrink-0 text-badge-teal" />
                          ) : (
                            <Square className="h-4 w-4 shrink-0 text-sage" />
                          )}
                          <span>
                            {ing.name} ({ing.quantity} {ing.unit})
                          </span>
                        </span>
                        <span className="shrink-0 font-extrabold">{formatVnd(ing.estimatedPriceVnd)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Hộp tổng hợp Shopping List real-time (BR-02) */}
              <div className="rounded-[24px] border border-health-safe-border bg-pop-mint p-5 text-forest">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase">
                      <ShoppingBasket className="h-4 w-4" /> Cần mua thêm ({toBuyCount} nguyên liệu)
                    </p>
                    <p className="font-display mt-1 text-3xl font-black">{formatVnd(totalCostVnd)}</p>
                    {savedCostVnd > 0 && (
                      <p className="mt-1 text-xs font-bold text-health-safe">
                        🎉 Đã trừ {formatVnd(savedCostVnd)} từ {ownedIds.length} nguyên liệu có sẵn!
                      </p>
                    )}
                    {currency !== 'VND' && <p className="mt-1 text-xs font-semibold text-sage">💱 {pppDisclaimer}</p>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyShoppingList}
                    disabled={!shoppingList}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-forest-deep disabled:opacity-50"
                  >
                    {copied ? <Check className="h-4 w-4 text-lime-pop" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Đã copy! Dán gửi Zalo ngay' : 'Copy Shopping List (gửi Zalo)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('EAT_OUT')}
                    className="inline-flex items-center gap-1.5 rounded-full border-2 border-forest bg-white px-4 py-2.5 text-xs font-extrabold text-forest transition hover:bg-cream"
                  >
                    <MapPin className="h-3.5 w-3.5" /> {eatOutLabel}?
                  </button>
                </div>
              </div>
            </div>

            {/* Cột phải: Các bước thực hiện */}
            <div className="space-y-4">
              <h2 className="font-display text-xl font-black text-forest">
                {isDrink ? 'Các bước pha chế' : 'Các bước thực hiện'}
              </h2>
              <ol className="space-y-3">
                {data.instructions.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-2xl border border-sand-border bg-cream p-4 text-sm text-forest"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed font-medium">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          /* TAB 2: ĐI ĂN / UỐNG NGOÀI — KHOẢNG GIÁ MIN-MAX & GOOGLE MAPS (US-05) */
          <div className="mt-6 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div className="space-y-4 rounded-[24px] border border-sand-border bg-cream p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-pop-peach px-3.5 py-1 text-xs font-extrabold text-forest">
                <Store className="h-3.5 w-3.5" /> Chế độ {eatOutLabel} • US-05
              </span>
              <h2 className="font-display text-2xl font-black text-forest">
                Khoảng giá tham khảo ngoài quán
              </h2>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display text-4xl font-black text-crimson">
                  {dish.eatOutMinPriceVnd != null ? formatVnd(dish.eatOutMinPriceVnd) : formatVnd(dish.estimatedCookPriceVnd)}
                </span>
                {dish.eatOutMaxPriceVnd != null && dish.eatOutMaxPriceVnd !== dish.eatOutMinPriceVnd && (
                  <>
                    <span className="text-lg font-bold text-sage">đến</span>
                    <span className="font-display text-4xl font-black text-forest">
                      {formatVnd(dish.eatOutMaxPriceVnd)}
                    </span>
                  </>
                )}
              </div>
              {currency !== 'VND' && <p className="text-xs font-semibold text-sage">💱 {pppDisclaimer}</p>}

              {dish.estimatedCookPriceVnd != null &&
                dish.eatOutMinPriceVnd != null &&
                dish.estimatedCookPriceVnd < dish.eatOutMinPriceVnd && (
                  <p className="rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-2.5 text-xs font-bold text-health-safe">
                    💡 Mẹo tiết kiệm: {cookLabel} món này chỉ tốn khoảng <b>{formatVnd(dish.estimatedCookPriceVnd)}</b> (rẻ hơn từ{' '}
                    <b>{formatVnd(dish.eatOutMinPriceVnd - dish.estimatedCookPriceVnd)}</b>).
                  </p>
                )}

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-deep"
                >
                  <MapPin className="h-4 w-4" /> Mở Google Maps tìm quán gần nhất
                </a>
                <button
                  type="button"
                  onClick={() => setActiveTab('COOK')}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-forest bg-white px-5 py-3 text-sm font-extrabold text-forest transition hover:bg-pop-mint"
                >
                  <Utensils className="h-4 w-4" /> Chuyển sang {cookLabel}
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-[24px] border border-sand-border bg-pop-apricot/45 p-6 text-center">
              {dish.imageUrl ? (
                <img
                  src={dish.imageUrl}
                  alt={dish.name}
                  className="h-52 w-full rounded-2xl object-cover shadow-sm"
                />
              ) : (
                <div className="flex h-44 w-44 items-center justify-center rounded-full bg-white text-8xl shadow-sm">
                  {isDrink ? '🧋' : '🍜'}
                </div>
              )}
              <p className="mt-4 text-xs font-semibold text-sage">
                Bấm nút Google Maps để mở nhanh danh sách quán <b>{dish.name}</b> xung quanh vị trí của bạn.
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-border bg-cream p-4 text-xs text-sage">
          <div className="flex items-start gap-2 max-w-2xl">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <p>{data.medicalDisclaimer}</p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => {
                setReportErr('');
                setShowReportModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-health-danger-border bg-white px-4 py-2 text-xs font-extrabold text-health-danger transition hover:bg-health-danger-bg"
            >
              <Flag className="h-3.5 w-3.5" /> Báo cáo sai giá / dị ứng
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-sand-border bg-white px-4 py-2 text-xs font-bold text-sage hover:border-forest hover:text-forest"
            >
              <Flag className="h-3.5 w-3.5" /> Đăng nhập để báo cáo
            </Link>
          )}
        </div>

        {reportMsg && (
          <p className="mt-3 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-2.5 text-sm font-bold text-health-safe">
            {reportMsg}
          </p>
        )}
      </div>

      {/* Nửa dưới trang Chi tiết: Đánh giá & Bình luận Món ăn / Đồ uống */}
      <DishReviewSection
        dish={dish}
        onReportReview={handleReportReview}
        onStatsChange={handleReviewStatsChange}
      />

      {/* Modal gửi Báo cáo vi phạm (US-09) */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[28px] border border-sand-border bg-white p-6 shadow-xl">
            <h3 className="font-display text-2xl font-black text-forest">Báo cáo vi phạm / Sai thông tin</h3>
            <p className="mt-1 text-xs text-sage">Món: <b>{dish.name}</b></p>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-extrabold text-forest uppercase">
                Lý do báo cáo
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest"
                >
                  <option value="WRONG_PRICE">Sai giá tiền ước tính</option>
                  <option value="WRONG_ALLERGEN">Sai hoặc thiếu cảnh báo dị ứng</option>
                  <option value="BAD_IMAGE">Ảnh mờ / không đúng món</option>
                  <option value="SPAM">Nội dung spam / không phù hợp</option>
                </select>
              </label>

              <label className="block text-xs font-extrabold text-forest uppercase">
                Mô tả chi tiết (tùy chọn)
                <textarea
                  rows={3}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  placeholder="Mô tả lỗi giá, nguyên liệu dị ứng còn thiếu..."
                  className="mt-1.5 w-full rounded-2xl border border-sand-border bg-cream px-4 py-2.5 text-sm font-medium text-forest outline-none focus:border-forest"
                />
              </label>

              {reportErr && (
                <p className="rounded-xl bg-health-danger-bg px-3 py-2 text-xs font-bold text-health-danger">{reportErr}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="rounded-full border border-sand-border px-4 py-2 text-sm font-bold text-sage hover:text-forest"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={submitReport}
                  className="rounded-full bg-crimson px-5 py-2 text-sm font-extrabold text-white hover:bg-crimson-deep disabled:opacity-50"
                >
                  {reportBusy ? 'Đang gửi…' : 'Gửi báo cáo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
