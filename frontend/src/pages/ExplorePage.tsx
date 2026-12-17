import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  CupSoda,
  HeartPulse,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Store,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { dishApi, type BlockedMatchDto, type DishCardDto } from '../api/client';
import { DishCard } from '../components/DishCard';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import type { CuisineType, ItemType } from '../types/culinova';

type ItemFilter = '' | ItemType;
type CuisineFilter = '' | CuisineType;

const SKELETON_COUNT = 8;

function DishCardSkeleton() {
  return (
    <div className="surface-card flex flex-col overflow-hidden rounded-2xl">
      <div className="skeleton-shimmer h-48 w-full" />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="skeleton-shimmer h-5 w-4/5 rounded-full" />
        <div className="skeleton-shimmer h-3.5 w-24 rounded-full" />
        <div className="flex items-center gap-3">
          <div className="skeleton-shimmer h-3.5 w-16 rounded-full" />
          <div className="skeleton-shimmer h-3.5 w-24 rounded-full" />
        </div>
        <div className="skeleton-shimmer h-6 w-36 rounded-full" />
        <div className="mt-auto space-y-1.5 pt-2">
          <div className="skeleton-shimmer h-3 w-20 rounded-full" />
          <div className="skeleton-shimmer h-6 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function ExplorePage() {
  const { currency, pppDisclaimer, toVnd, formatVnd } = useCurrency();
  const {
    allergiesCatalog,
    conditionsCatalog,
    allergyTagIds,
    conditionTagIds,
    loading: profileLoading,
  } = useHealthProfile();

  const [itemType, setItemType] = useState<ItemFilter>('');
  const [cuisineType, setCuisineType] = useState<CuisineFilter>('');
  const [mode, setMode] = useState<'COOK' | 'EAT_OUT'>('COOK');
  const [budgetInput, setBudgetInput] = useState('');
  const [search, setSearch] = useState('');
  const [dishes, setDishes] = useState<DishCardDto[]>([]);
  const [blockedMatches, setBlockedMatches] = useState<BlockedMatchDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  useEffect(() => {
    if (profileLoading) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setLoading(true);
      setApiError('');
      const parsedBudget = Number(budgetInput);
      const maxBudgetVnd = budgetInput.trim() !== '' && parsedBudget > 0 ? toVnd(parsedBudget) : undefined;
      dishApi
        .list({
          itemType: itemType || undefined,
          cuisineType: cuisineType || undefined,
          mode,
          maxBudgetVnd,
          search,
          allergyTagIds,
          conditionTagIds,
        })
        .then((res) => {
          if (cancelled) return;
          setDishes(res.dishes);
          setBlockedMatches(res.blockedMatches);
        })
        .catch(() => {
          if (cancelled) return;
          setApiError(
            'Không thể kết nối tới máy chủ thực đơn lúc này. Nếu máy chủ đang khởi động lại, vui lòng đợi vài giây rồi thử lại.',
          );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [itemType, cuisineType, mode, budgetInput, search, allergyTagIds, conditionTagIds, profileLoading, toVnd, reloadTick]);

  const pill = (active: boolean) =>
    `inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-extrabold transition-[background-color,color,border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
      active
        ? 'bg-forest text-white shadow-xs'
        : 'border border-sand-border bg-white text-forest hover:border-forest/40 hover:bg-pop-mint'
    }`;

  const resetAllFilters = () => {
    setSearch('');
    setBudgetInput('');
    setItemType('');
    setCuisineType('');
    setPage(1);
  };

  const activeAllergyNames = allergiesCatalog.filter((t) => allergyTagIds.includes(t.id)).map((t) => t.name);
  const activeConditionNames = conditionsCatalog.filter((t) => conditionTagIds.includes(t.id)).map((t) => t.name);

  const totalPages = Math.max(1, Math.ceil(dishes.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedDishes = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return dishes.slice(start, start + pageSize);
  }, [dishes, safePage, pageSize]);

  const goToPage = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    setPage(clamped);
    document.getElementById('explore-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-black text-forest">Khám phá thực đơn</h1>
          <p className="mt-1 text-sm text-sage">
            {loading
              ? 'Đang lọc thực đơn an toàn cho bạn…'
              : apiError
                ? 'Tạm thời gián đoạn kết nối tới thực đơn.'
                : `Tìm thấy ${dishes.length} lựa chọn phù hợp & an toàn cho bạn.`}
          </p>
        </div>
        <Link
          to="/health-profile"
          className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-forest bg-white px-4 text-xs font-extrabold text-forest transition hover:bg-pop-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <HeartPulse className="h-4 w-4 text-crimson" strokeWidth={2.2} />
          Chỉnh Hồ sơ sức khỏe ({allergyTagIds.length + conditionTagIds.length})
        </Link>
      </div>

      {/* Bộ lọc Ngân sách, Chế độ, Ẩm thực, Tìm kiếm */}
      <div className="surface-card space-y-4 p-5 md:p-6">
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr_auto]">
          <div>
            <label
              htmlFor="explore-search-input"
              className="block text-xs font-extrabold tracking-wide text-sage uppercase"
            >
              Tìm kiếm Món ăn / Đồ uống
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-sage"
                strokeWidth={2.2}
              />
              <input
                id="explore-search-input"
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="VD: Cơm chiên hải sản, Bạc xỉu, Matcha…"
                className="w-full rounded-full border border-sand-border bg-cream py-2.5 pr-10 pl-10 text-sm font-semibold text-forest outline-none transition focus:border-forest focus:bg-white"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sage transition hover:text-forest"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="explore-budget-input"
              className="block text-xs font-extrabold tracking-wide text-sage uppercase"
            >
              Ngân sách tối đa ({currency})
            </label>
            <div className="relative mt-1.5">
              <input
                id="explore-budget-input"
                type="number"
                min={0}
                value={budgetInput}
                onChange={(e) => {
                  setBudgetInput(e.target.value);
                  setPage(1);
                }}
                placeholder={currency === 'VND' ? 'VD: 50000' : 'Không giới hạn'}
                className="w-full rounded-full border border-sand-border bg-cream py-2.5 pr-10 pl-4 text-sm font-bold text-forest outline-none transition focus:border-forest focus:bg-white"
              />
              {budgetInput && (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetInput('');
                    setPage(1);
                  }}
                  aria-label="Xóa mức ngân sách"
                  className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sage transition hover:text-forest"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <button
              type="button"
              aria-pressed={mode === 'COOK'}
              onClick={() => {
                setMode('COOK');
                setPage(1);
              }}
              className={pill(mode === 'COOK')}
            >
              <ChefHat className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Tự làm
            </button>
            <button
              type="button"
              aria-pressed={mode === 'EAT_OUT'}
              onClick={() => {
                setMode('EAT_OUT');
                setPage(1);
              }}
              className={pill(mode === 'EAT_OUT')}
            >
              <Store className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Ra quán
            </button>
            <Link
              to="/random"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-lime-pop px-4 text-sm font-extrabold text-forest transition hover:bg-lime-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <Shuffle className="h-4 w-4" strokeWidth={2.2} />
              Random
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-4">
          <button
            type="button"
            aria-pressed={itemType === ''}
            onClick={() => {
              setItemType('');
              setPage(1);
            }}
            className={pill(itemType === '')}
          >
            Tất cả
          </button>
          <button
            type="button"
            aria-pressed={itemType === 'FOOD'}
            onClick={() => {
              setItemType('FOOD');
              setPage(1);
            }}
            className={pill(itemType === 'FOOD')}
          >
            <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            Món ăn
          </button>
          <button
            type="button"
            aria-pressed={itemType === 'DRINK'}
            onClick={() => {
              setItemType('DRINK');
              setPage(1);
            }}
            className={pill(itemType === 'DRINK')}
          >
            <CupSoda className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            Đồ uống
          </button>
          <span className="mx-1 hidden h-5 w-px bg-sand-border sm:inline-block" aria-hidden="true" />
          <button
            type="button"
            aria-pressed={cuisineType === ''}
            onClick={() => {
              setCuisineType('');
              setPage(1);
            }}
            className={pill(cuisineType === '')}
          >
            Mọi ẩm thực
          </button>
          <button
            type="button"
            aria-pressed={cuisineType === 'VIET'}
            onClick={() => {
              setCuisineType('VIET');
              setPage(1);
            }}
            className={pill(cuisineType === 'VIET')}
          >
            Việt
          </button>
          <button
            type="button"
            aria-pressed={cuisineType === 'ASIA'}
            onClick={() => {
              setCuisineType('ASIA');
              setPage(1);
            }}
            className={pill(cuisineType === 'ASIA')}
          >
            Á
          </button>
          <button
            type="button"
            aria-pressed={cuisineType === 'EUROPE'}
            onClick={() => {
              setCuisineType('EUROPE');
              setPage(1);
            }}
            className={pill(cuisineType === 'EUROPE')}
          >
            Âu
          </button>
        </div>

        {/* Trạng thái hồ sơ sức khỏe đang bật & ghi chú PPP */}
        <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-3 text-xs">
          {activeAllergyNames.map((n) => (
            <span
              key={n}
              className="inline-flex items-center gap-1.5 rounded-full border border-health-danger-border bg-health-danger-bg px-2.5 py-1 font-extrabold text-health-danger"
            >
              <Ban className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Lọc dị ứng: {n}
            </span>
          ))}
          {activeConditionNames.map((n) => (
            <span
              key={n}
              className="inline-flex items-center gap-1.5 rounded-full border border-health-warn-border bg-health-warn-bg px-2.5 py-1 font-extrabold text-health-warn"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Bệnh lý: {n}
            </span>
          ))}
          {activeAllergyNames.length === 0 && activeConditionNames.length === 0 && (
            <span className="inline-flex items-center gap-1.5 text-sage">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-health-safe" strokeWidth={2.2} />
              Chưa bật bộ lọc sức khỏe nào.
            </span>
          )}
          {currency !== 'VND' && (
            <span className="ml-auto inline-flex items-center gap-1.5 font-semibold text-forest">
              <ArrowLeftRight className="h-3.5 w-3.5 shrink-0 text-badge-teal" strokeWidth={2.2} />
              {pppDisclaimer}
            </span>
          )}
        </div>
      </div>

      {/* BR-08: Cảnh báo đỏ + Gợi ý 2-3 món thay thế an toàn khi tìm trúng món dị ứng */}
      {blockedMatches.length > 0 && (
        <div className="space-y-4">
          {blockedMatches.map((bm) => (
            <div
              key={bm.dish.id}
              className="rounded-[24px] border-2 border-health-danger-border bg-health-danger-bg p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-health-danger text-white">
                    <Ban className="h-5 w-5" strokeWidth={2.2} />
                  </span>
                  <div>
                    <span className="text-xs font-extrabold tracking-wide text-health-danger uppercase">
                      Cảnh báo dị ứng (BR-08) — Đã chặn khỏi danh sách an toàn
                    </span>
                    <h2 className="heading-ui mt-0.5 text-2xl text-health-danger">{bm.dish.name}</h2>
                    <p className="mt-1 text-sm font-semibold text-health-danger">
                      Chứa thành phần bạn bị dị ứng:{' '}
                      {bm.dish.allergenWarnings
                        .map((w) => `${w.tagName} (${w.matchedIngredients.join(', ')})`)
                        .join(' • ')}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-health-danger-border bg-white px-3.5 py-1 text-xs font-extrabold text-health-danger">
                  Giá gốc ~ {formatVnd(bm.dish.estimatedCookPriceVnd)}
                </span>
              </div>

              {bm.alternatives.length > 0 && (
                <div className="mt-5">
                  <p className="heading-ui mb-3 inline-flex items-center gap-1.5 text-sm text-forest">
                    <Sparkles className="h-4 w-4 shrink-0 text-badge-teal" strokeWidth={2.2} />
                    Gợi ý {bm.alternatives.length} lựa chọn thay thế an toàn (cùng phân loại &amp; mức giá tương đương):
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {bm.alternatives.map((alt) => (
                      <DishCard key={alt.id} dish={alt} mode={mode} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Danh sách món an toàn — 6 trạng thái UI đầy đủ */}
      {apiError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-4 rounded-[24px] border border-health-danger-border bg-health-danger-bg px-6 py-10 text-center"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-health-danger text-white shadow-xs">
            <AlertCircle className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <div className="max-w-md space-y-1.5">
            <h2 className="heading-ui text-lg text-health-danger">Tạm thời không tải được thực đơn</h2>
            <p className="text-sm font-semibold text-health-danger/90">{apiError}</p>
          </div>
          <button
            type="button"
            onClick={() => setReloadTick((tick) => tick + 1)}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-health-danger px-5 text-xs font-extrabold text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-health-danger"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2.2} />
            Thử tải lại
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-6" aria-busy="true" aria-label="Đang tải danh sách thực đơn">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="skeleton-shimmer h-4 w-56 rounded-full" />
            <div className="skeleton-shimmer h-8 w-36 rounded-full" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: SKELETON_COUNT }, (_, idx) => (
              <DishCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      ) : dishes.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center gap-4 px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-sand-border bg-cream text-forest">
            <SearchX className="h-7 w-7 text-sage" strokeWidth={2.2} />
          </span>
          <div className="max-w-md space-y-1.5">
            <h2 className="heading-ui text-xl text-forest">Chưa tìm thấy món phù hợp</h2>
            <p className="text-sm text-sage">
              Không có món an toàn nào khớp đồng thời với từ khóa, mức ngân sách và bộ lọc ẩm thực hiện tại. Hãy nới rộng ngân sách hoặc đặt lại bộ lọc để xem thêm gợi ý.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-forest px-5 text-sm font-extrabold text-white transition hover:bg-forest-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
            Xóa toàn bộ bộ lọc
          </button>
        </div>
      ) : (
        <div id="explore-results" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-sage">
            <span>
              Hiển thị{' '}
              <strong className="text-forest">
                {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, dishes.length)}
              </strong>{' '}
              trong tổng <strong className="text-forest">{dishes.length}</strong> món an toàn
            </span>
            <label className="inline-flex items-center gap-2">
              <span>Mỗi trang:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Số món hiển thị mỗi trang"
                className="h-9 rounded-full border border-sand-border bg-white px-3 font-extrabold text-forest outline-none focus:border-forest"
              >
                <option value={8}>8 món</option>
                <option value={12}>12 món</option>
                <option value={24}>24 món</option>
              </select>
            </label>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagedDishes.map((d) => (
              <DishCard key={d.id} dish={d} mode={mode} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Phân trang thực đơn"
              className="flex flex-wrap items-center justify-center gap-2 pt-2"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-full border border-sand-border bg-white px-4 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={2.2} /> Trước
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => goToPage(p)}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={`flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full px-3 text-xs font-extrabold transition ${
                    p === safePage
                      ? 'bg-forest text-white shadow-sm'
                      : 'border border-sand-border bg-white text-forest hover:border-forest'
                  }`}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-full border border-sand-border bg-white px-4 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sau <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
