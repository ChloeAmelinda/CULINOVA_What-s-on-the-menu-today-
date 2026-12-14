import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, ChevronLeft, ChevronRight, HeartPulse, Search, Shuffle } from 'lucide-react';
import { dishApi, type BlockedMatchDto, type DishCardDto } from '../api/client';
import { DishCard } from '../components/DishCard';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import type { CuisineType, ItemType } from '../types/culinova';

type ItemFilter = '' | ItemType;
type CuisineFilter = '' | CuisineType;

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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  useEffect(() => {
    if (profileLoading) return;
    const timer = setTimeout(() => {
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
          setDishes(res.dishes);
          setBlockedMatches(res.blockedMatches);
        })
        .catch(() => {
          setApiError(
            'Không tải được danh sách món từ Backend. Nếu bạn đang chạy Backend bản cũ trước đó, hãy bấm Ctrl + C và chạy lại .\\mvnw.cmd spring-boot:run rồi tải lại trang.',
          );
        })
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [itemType, cuisineType, mode, budgetInput, search, allergyTagIds, conditionTagIds, profileLoading, toVnd]);

  const pill = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-extrabold transition ${
      active ? 'bg-forest text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-mint'
    }`;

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
            {loading ? 'Đang lọc thực đơn…' : `Tìm thấy ${dishes.length} lựa chọn phù hợp & an toàn cho bạn.`}
          </p>
        </div>
        <Link
          to="/health-profile"
          className="inline-flex items-center gap-2 rounded-full border-2 border-forest bg-white px-4 py-2 text-xs font-extrabold text-forest transition hover:bg-pop-mint"
        >
          <HeartPulse className="h-4 w-4 text-crimson" />
          Chỉnh Hồ sơ sức khỏe ({allergyTagIds.length + conditionTagIds.length})
        </Link>
      </div>

      {/* Bộ lọc Ngân sách, Chế độ, Ẩm thực, Tìm kiếm */}
      <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-5">
        <div className="grid gap-4 md:grid-cols-[1.4fr_1fr_auto]">
          <div>
            <label className="block text-xs font-extrabold tracking-wide text-sage uppercase">Tìm kiếm Món ăn / Đồ uống</label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-sage" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="VD: Cơm chiên hải sản, Bạc xỉu, Matcha…"
                className="w-full rounded-full border border-sand-border bg-cream py-2.5 pr-4 pl-10 text-sm font-semibold text-forest outline-none focus:border-forest focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold tracking-wide text-sage uppercase">
              Ngân sách tối đa ({currency})
            </label>
            <input
              type="number"
              min={0}
              value={budgetInput}
              onChange={(e) => {
                setBudgetInput(e.target.value);
                setPage(1);
              }}
              placeholder={currency === 'VND' ? 'VD: 50000' : 'Không giới hạn'}
              className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest focus:bg-white"
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('COOK');
                setPage(1);
              }}
              className={pill(mode === 'COOK')}
            >
              Tự làm
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('EAT_OUT');
                setPage(1);
              }}
              className={pill(mode === 'EAT_OUT')}
            >
              Ra quán
            </button>
            <Link
              to="/random"
              className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-4 py-2 text-sm font-extrabold text-forest hover:bg-lime-deep"
            >
              <Shuffle className="h-4 w-4" /> Random
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-4">
          <button onClick={() => { setItemType(''); setPage(1); }} className={pill(itemType === '')}>Tất cả</button>
          <button onClick={() => { setItemType('FOOD'); setPage(1); }} className={pill(itemType === 'FOOD')}>🍽️ Món ăn</button>
          <button onClick={() => { setItemType('DRINK'); setPage(1); }} className={pill(itemType === 'DRINK')}>🧋 Đồ uống</button>
          <span className="mx-1 h-5 w-px bg-sand-border" />
          <button onClick={() => { setCuisineType(''); setPage(1); }} className={pill(cuisineType === '')}>Mọi ẩm thực</button>
          <button onClick={() => { setCuisineType('VIET'); setPage(1); }} className={pill(cuisineType === 'VIET')}>Việt</button>
          <button onClick={() => { setCuisineType('ASIA'); setPage(1); }} className={pill(cuisineType === 'ASIA')}>Á</button>
          <button onClick={() => { setCuisineType('EUROPE'); setPage(1); }} className={pill(cuisineType === 'EUROPE')}>Âu</button>
        </div>

        {/* Trạng thái hồ sơ sức khỏe đang bật & ghi chú PPP */}
        <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-3 text-xs">
          {activeAllergyNames.map((n) => (
            <span key={n} className="rounded-full border border-health-danger-border bg-health-danger-bg px-2.5 py-1 font-extrabold text-health-danger">
              ⛔ Lọc dị ứng: {n}
            </span>
          ))}
          {activeConditionNames.map((n) => (
            <span key={n} className="rounded-full border border-health-warn-border bg-health-warn-bg px-2.5 py-1 font-extrabold text-health-warn">
              ⚠️ Bệnh lý: {n}
            </span>
          ))}
          {activeAllergyNames.length === 0 && activeConditionNames.length === 0 && (
            <span className="text-sage">Chưa bật bộ lọc sức khỏe nào.</span>
          )}
          {currency !== 'VND' && (
            <span className="ml-auto font-semibold text-forest">
              💱 {pppDisclaimer}
            </span>
          )}
        </div>
      </div>

      {/* BR-08: Cảnh báo đỏ + Gợi ý 2-3 món thay thế an toàn khi tìm trúng món dị ứng */}
      {blockedMatches.length > 0 && (
        <div className="space-y-4">
          {blockedMatches.map((bm) => (
            <div key={bm.dish.id} className="rounded-[28px] border-2 border-health-danger bg-health-danger-bg p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-health-danger text-white">
                    <Ban className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="text-xs font-extrabold tracking-wide text-health-danger uppercase">
                      Cảnh báo dị ứng (BR-08) — Đã chặn khỏi danh sách an toàn
                    </span>
                    <h2 className="font-display text-2xl font-black text-health-danger">{bm.dish.name}</h2>
                    <p className="mt-1 text-sm font-semibold text-health-danger">
                      Chứa thành phần bạn bị dị ứng:{' '}
                      {bm.dish.allergenWarnings
                        .map((w) => `${w.tagName} (${w.matchedIngredients.join(', ')})`)
                        .join(' • ')}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-health-danger">
                  Giá gốc ~ {formatVnd(bm.dish.estimatedCookPriceVnd)}
                </span>
              </div>

              {bm.alternatives.length > 0 && (
                <div className="mt-5">
                  <p className="mb-3 text-sm font-extrabold text-forest">
                    ✨ Gợi ý {bm.alternatives.length} lựa chọn thay thế an toàn (cùng phân loại &amp; mức giá tương đương):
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

      {/* Danh sách món an toàn */}
      {apiError ? (
        <div className="rounded-2xl border border-health-danger-border bg-health-danger-bg p-6 text-center text-sm font-bold text-health-danger">
          {apiError}
        </div>
      ) : loading ? (
        <div className="rounded-2xl border border-sand-border bg-white p-10 text-center text-sm font-semibold text-sage">
          Đang tải thực đơn…
        </div>
      ) : dishes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sand-border bg-white p-10 text-center text-sm text-sage">
          Không tìm thấy món an toàn nào khớp bộ lọc hiện tại. Hãy nới ngân sách hoặc xóa từ khóa tìm kiếm.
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
                className="rounded-full border border-sand-border bg-white px-3 py-1 font-extrabold text-forest outline-none focus:border-forest"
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
                className="inline-flex h-10 items-center gap-1 rounded-full border border-sand-border bg-white px-4 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Trước
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => goToPage(p)}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold transition ${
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
                className="inline-flex h-10 items-center gap-1 rounded-full border border-sand-border bg-white px-4 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sau <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
