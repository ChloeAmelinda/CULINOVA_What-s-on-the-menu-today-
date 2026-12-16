import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ImagePlus,
  ListChecks,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  dishApi,
  ingredientApi,
  toApiError,
  uploadApi,
  type DuplicateMatchDto,
  type IngredientCatalogItem,
  type MyDishDto,
} from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { IngredientPicker } from '../components/IngredientPicker';
import { useAuth } from '../auth/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import type { CuisineType, DishMode, ItemType } from '../types/culinova';

interface DraftIngredient {
  ingredientId: number;
  name: string;
  quantity: string;
  unit: string;
  estimatedPriceVnd: string;
  allergyTags: string[];
}

export function ContributePage() {
  const { user, loading: authLoading } = useAuth();
  const { formatVnd } = useCurrency();

  const [tab, setTab] = useState<'FORM' | 'MINE'>('FORM');
  const [catalog, setCatalog] = useState<IngredientCatalogItem[]>([]);
  const [myDishes, setMyDishes] = useState<MyDishDto[]>([]);
  const [mineFilter, setMineFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [loadingMine, setLoadingMine] = useState(false);

  // Form states (WF-03A)
  const [name, setName] = useState('');
  const [duplicates, setDuplicates] = useState<DuplicateMatchDto[]>([]);
  const [itemType, setItemType] = useState<ItemType>('FOOD');
  const [cuisineType, setCuisineType] = useState<CuisineType>('VIET');
  const [mode, setMode] = useState<DishMode>('BOTH');
  const [prepTimeMins, setPrepTimeMins] = useState('20');
  const [eatOutMin, setEatOutMin] = useState('');
  const [eatOutMax, setEatOutMax] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [ingredients, setIngredients] = useState<DraftIngredient[]>([]);
  const [steps, setSteps] = useState<string[]>(['']);
  const [allergenConfirmed, setAllergenConfirmed] = useState(false);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmRemoveImgOpen, setConfirmRemoveImgOpen] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    ingredientApi.listAll().then(setCatalog).catch(() => {});
  }, []);

  const loadMyDishes = () => {
    if (!user) return;
    setLoadingMine(true);
    dishApi
      .myDishes()
      .then(setMyDishes)
      .catch(() => {})
      .finally(() => setLoadingMine(false));
  };

  useEffect(() => {
    if (user) loadMyDishes();
  }, [user]);

  // Chống trùng tên tự động (debounce 350ms -> GET /api/v1/dishes/check-duplicate)
  useEffect(() => {
    if (!user || name.trim().length < 2) {
      setDuplicates([]);
      return;
    }
    const t = setTimeout(() => {
      dishApi
        .checkDuplicate(name.trim())
        .then((res) => setDuplicates(res.matches))
        .catch(() => setDuplicates([]));
    }, 350);
    return () => clearTimeout(t);
  }, [name, user]);

  const totalCookPriceVnd = useMemo(
    () => ingredients.reduce((sum, i) => sum + (Number(i.estimatedPriceVnd) || 0), 0),
    [ingredients],
  );

  const detectedAllergens = useMemo(() => {
    const set = new Set<string>();
    ingredients.forEach((i) => i.allergyTags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [ingredients]);

  const handleAddIngredient = (ing: IngredientCatalogItem) => {
    if (ingredients.some((i) => i.ingredientId === ing.id)) return;
    setIngredients((prev) => [
      ...prev,
      {
        ingredientId: ing.id,
        name: ing.name,
        quantity: '1',
        unit: ing.defaultUnit || 'phần',
        estimatedPriceVnd: String(Math.round(ing.referencePriceVnd)),
        allergyTags: ing.allergyTags,
      },
    ]);
  };

  const handleCatalogAdded = (newIng: IngredientCatalogItem) => {
    setCatalog((prev) =>
      prev.some((x) => x.id === newIng.id)
        ? prev
        : [...prev, newIng].sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    );
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file) {
      if (imageInputRef.current) imageInputRef.current.value = '';
      return;
    }
    setError('');
    if (file.size > 5 * 1024 * 1024) {
      if (imageInputRef.current) imageInputRef.current.value = '';
      setError('Ảnh vượt quá 5MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadApi.dishImage(file);
      setImageUrl(res.imageUrl);
      if (imageInputRef.current) imageInputRef.current.value = '';
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const resetFormFields = () => {
    setName('');
    setDuplicates([]);
    setItemType('FOOD');
    setCuisineType('VIET');
    setMode('BOTH');
    setPrepTimeMins('20');
    setImageUrl(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    setEatOutMin('');
    setEatOutMax('');
    setIngredients([]);
    setSteps(['']);
    setAllergenConfirmed(false);
    setError('');
  };

  const cleanSteps = useMemo(() => steps.map((s) => s.trim()).filter(Boolean), [steps]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (name.trim().length < 2) return setError('Vui lòng nhập tên món ăn hoặc đồ uống (tối thiểu 2 ký tự).');
    if (ingredients.length === 0) return setError('Vui lòng chọn ít nhất 1 nguyên liệu chuẩn.');
    if (cleanSteps.length === 0) return setError('Vui lòng nhập ít nhất 1 bước thực hiện.');
    if (!allergenConfirmed) return setError('Bạn bắt buộc phải tick xác nhận an toàn dị ứng trước khi gửi duyệt.');
    setConfirmSubmitOpen(true);
  };

  const executeSubmitDish = async () => {
    setError('');
    setSubmitting(true);
    try {
      await dishApi.createDish({
        name: name.trim(),
        itemType,
        cuisineType,
        mode,
        imageUrl,
        eatOutMinPriceVnd: eatOutMin.trim() ? Number(eatOutMin) : null,
        eatOutMaxPriceVnd: eatOutMax.trim() ? Number(eatOutMax) : null,
        prepTimeMins: Math.max(1, Number(prepTimeMins) || 15),
        instructions: cleanSteps,
        ingredients: ingredients.map((i) => ({
          ingredientId: i.ingredientId,
          quantity: Math.max(0.1, Number(i.quantity) || 1),
          unit: i.unit.trim() || 'phần',
          estimatedPriceVnd: Math.max(0, Number(i.estimatedPriceVnd) || 0),
        })),
        allergenConfirmed,
      });

      setConfirmSubmitOpen(false);
      setSuccessMsg('🎉 Đã gửi bài đóng góp thành công! Món của bạn đang ở trạng thái PENDING chờ Admin kiểm duyệt.');
      resetFormFields();
      loadMyDishes();
      setTab('MINE');
    } catch (err) {
      setError(toApiError(err).message);
      setConfirmSubmitOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return <div className="rounded-[28px] border border-sand-border bg-white p-10 text-center text-sm text-sage">Đang kiểm tra tài khoản…</div>;
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-xl rounded-[28px] border border-sand-border bg-white p-8 text-center">
        <span className="inline-block rounded-full bg-box-pink px-3.5 py-1 text-xs font-black text-burgundy">
          Đóng góp cộng đồng (UGC) • US-08
        </span>
        <h1 className="font-display mt-3 text-3xl font-black text-forest">Đăng nhập để đóng góp công thức</h1>
        <p className="mt-2 text-sm text-sage">
          Thành viên đã xác thực mới có thể đóng góp Món ăn/Đồ uống mới và theo dõi trạng thái duyệt bài (PENDING / APPROVED / REJECTED).
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/login" className="rounded-full bg-forest px-6 py-3 text-sm font-extrabold text-white hover:bg-forest-deep">
            Đăng nhập ngay
          </Link>
          <Link to="/register" className="rounded-full border-2 border-forest bg-white px-6 py-3 text-sm font-extrabold text-forest hover:bg-pop-mint">
            Tạo tài khoản mới
          </Link>
        </div>
      </section>
    );
  }

  const filteredMine = myDishes.filter((d) => mineFilter === 'ALL' || d.status === mineFilter);

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
            Đóng góp cộng đồng • WF-03A &amp; US-08/09
          </span>
          <h1 className="font-display mt-2 text-3xl font-black text-forest md:text-4xl">
            Đóng góp Món ăn &amp; Đồ uống
          </h1>
          <p className="mt-1 text-sm text-sage">
            Chia sẻ công thức của bạn với cộng đồng Culinova. Mọi bài mới sẽ có trạng thái <b>PENDING</b> chờ kiểm duyệt.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('FORM')}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === 'FORM' ? 'bg-crimson text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-mint'
            }`}
          >
            <Plus className="h-4 w-4" /> Đăng món mới
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('MINE');
              loadMyDishes();
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === 'MINE' ? 'bg-forest text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-mint'
            }`}
          >
            <ListChecks className="h-4 w-4" /> Bài của tôi ({myDishes.length})
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {tab === 'FORM' ? (
        <form onSubmit={handleSubmit} className="space-y-6 rounded-[28px] border border-sand-border bg-white p-6 md:p-8" noValidate>
          {/* Tên món + cảnh báo trùng tên (check-duplicate) */}
          <div>
            <label htmlFor="ugc-name" className="block text-sm font-extrabold text-forest">
              Tên món ăn / đồ uống *
            </label>
            <input
              id="ugc-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Trứng chiên cà chua kiểu nhà, Trà sữa Oolong..."
              className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-3 text-sm font-semibold text-forest outline-none focus:border-forest"
            />
            {duplicates.length > 0 && (
              <div className="mt-2.5 rounded-2xl border border-health-warn-border bg-health-warn-bg p-3.5 text-xs text-health-warn">
                <p className="flex items-center gap-1.5 font-extrabold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Đã có {duplicates.length} công thức tương tự trên Culinova (bạn vẫn có thể đăng nếu cách làm khác biệt):
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 font-semibold">
                  {duplicates.map((d) => (
                    <li key={d.id}>
                      {d.name} ({d.itemType === 'DRINK' ? 'Đồ uống' : 'Món ăn'}) — bởi {d.authorName} [{d.status}]
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Phân loại, Ẩm thực, Chế độ, Thời gian */}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Phân loại *</label>
              <select
                value={itemType}
                onChange={(e) => setItemType(e.target.value as ItemType)}
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-3.5 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              >
                <option value="FOOD">🍽️ Món ăn (FOOD)</option>
                <option value="DRINK">🧋 Đồ uống (DRINK)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Ẩm thực *</label>
              <select
                value={cuisineType}
                onChange={(e) => setCuisineType(e.target.value as CuisineType)}
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-3.5 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              >
                <option value="VIET">Việt Nam</option>
                <option value="ASIA">Châu Á</option>
                <option value="EUROPE">Châu Âu</option>
                <option value="OTHER">Khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Chế độ *</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as DishMode)}
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-3.5 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              >
                <option value="BOTH">Cả Tự làm &amp; Ra quán</option>
                <option value="COOK">Chỉ Tự làm</option>
                <option value="EAT_OUT">Chỉ Ra quán</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Thời gian (phút)</label>
              <input
                type="number"
                min={1}
                max={600}
                value={prepTimeMins}
                onChange={(e) => setPrepTimeMins(e.target.value)}
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-3.5 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              />
            </div>
          </div>

          {/* Giá ăn/uống ngoài Min-Max */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Giá ra quán tối thiểu (VNĐ — tùy chọn)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={eatOutMin}
                onChange={(e) => setEatOutMin(e.target.value)}
                placeholder="VD: 30000"
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-sage uppercase">Giá ra quán tối đa (VNĐ — tùy chọn)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={eatOutMax}
                onChange={(e) => setEatOutMax(e.target.value)}
                placeholder="VD: 55000"
                className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
              />
            </div>
          </div>

          {/* Upload ảnh minh họa */}
          <div>
            <label className="block text-sm font-extrabold text-forest">Hình ảnh minh họa (JPG / PNG / WebP ≤ 5MB)</label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-dashed border-forest bg-cream px-5 py-2.5 text-sm font-extrabold text-forest transition hover:bg-pop-mint">
                <ImagePlus className="h-4 w-4" />
                <span>{uploading ? 'Đang tải ảnh lên…' : imageUrl ? 'Đổi ảnh khác' : 'Tải ảnh từ máy'}</span>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    e.currentTarget.value = '';
                    void handleUploadImage(selected);
                  }}
                />
              </label>
              {imageUrl && (
                <div className="flex items-center gap-3">
                  <img src={imageUrl} alt="Xem trước món" className="h-16 w-16 rounded-2xl border border-sand-border object-cover" />
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveImgOpen(true)}
                    className="text-xs font-extrabold text-crimson hover:underline"
                  >
                    Gỡ ảnh
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Chọn nguyên liệu chuẩn & tự quét dị ứng */}
          <div className="space-y-3 rounded-2xl border border-sand-border bg-cream p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-extrabold text-forest">Nguyên liệu &amp; Gia vị *</label>
              <span className="rounded-full border border-sand-border bg-white px-3 py-1 text-xs font-extrabold text-forest">
                Tổng giá tự làm ước tính: {formatVnd(totalCookPriceVnd)}
              </span>
            </div>

            <IngredientPicker
              catalog={catalog}
              selectedIds={ingredients.map((i) => i.ingredientId)}
              onSelect={handleAddIngredient}
              onCatalogAdded={handleCatalogAdded}
            />

            {ingredients.length > 0 && (
              <div className="space-y-2 pt-2">
                {ingredients.map((item, idx) => (
                  <div
                    key={item.ingredientId}
                    className="grid items-center gap-2 rounded-2xl border border-sand-border bg-white p-3 sm:grid-cols-[1.5fr_0.7fr_0.8fr_1fr_auto]"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-forest">{item.name}</p>
                      {item.allergyTags.length > 0 && (
                        <p className="text-[11px] font-bold text-health-danger">⛔ Dị ứng: {item.allergyTags.join(', ')}</p>
                      )}
                    </div>
                    <input
                      type="number"
                      min="0.1"
                      step="0.5"
                      value={item.quantity}
                      aria-label="Số lượng"
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, quantity: e.target.value } : x)),
                        )
                      }
                      className="rounded-xl border border-sand-border bg-cream px-2.5 py-1.5 text-sm font-bold text-forest"
                    />
                    <input
                      type="text"
                      value={item.unit}
                      aria-label="Đơn vị"
                      onChange={(e) =>
                        setIngredients((prev) => prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x)))
                      }
                      className="rounded-xl border border-sand-border bg-cream px-2.5 py-1.5 text-sm font-semibold text-forest"
                    />
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      value={item.estimatedPriceVnd}
                      aria-label="Giá ước tính VNĐ"
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, estimatedPriceVnd: e.target.value } : x)),
                        )
                      }
                      className="rounded-xl border border-sand-border bg-cream px-2.5 py-1.5 text-sm font-bold text-forest"
                    />
                    <button
                      type="button"
                      onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-full p-2 text-sage transition hover:bg-health-danger-bg hover:text-health-danger"
                      aria-label="Xóa nguyên liệu"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {detectedAllergens.length > 0 && (
              <div className="rounded-xl border border-health-danger-border bg-health-danger-bg px-3.5 py-2 text-xs font-bold text-health-danger">
                Hệ thống tự quét thấy thành phần dị ứng: {detectedAllergens.join(', ')}.
              </div>
            )}
          </div>

          {/* Các bước thực hiện */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-extrabold text-forest">Các bước thực hiện *</label>
              <button
                type="button"
                onClick={() => setSteps((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 rounded-full border border-forest px-3 py-1 text-xs font-extrabold text-forest hover:bg-pop-mint"
              >
                <Plus className="h-3.5 w-3.5" /> Thêm bước
              </button>
            </div>
            {steps.map((s, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-extrabold text-white">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={s}
                  placeholder={`Mô tả bước ${idx + 1}…`}
                  onChange={(e) => setSteps((prev) => prev.map((x, i) => (i === idx ? e.target.value : x)))}
                  className="flex-1 rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-medium text-forest outline-none focus:border-forest"
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-full p-2 text-sage hover:bg-health-danger-bg hover:text-health-danger"
                    aria-label="Xóa bước"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Hộp Checkbox Xác nhận an toàn dị ứng màu đỏ (bắt buộc theo WF-03A) */}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-health-danger bg-health-danger-bg p-4 text-sm font-bold text-health-danger">
            <input
              type="checkbox"
              checked={allergenConfirmed}
              onChange={(e) => setAllergenConfirmed(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-crimson"
            />
            <span>
              <span className="inline-flex items-center gap-1 font-extrabold uppercase">
                <ShieldAlert className="h-4 w-4" /> Xác nhận an toàn dị ứng (Bắt buộc):
              </span>{' '}
              Tôi xác nhận đã khai báo đầy đủ tất cả nguyên liệu có nguy cơ gây dị ứng (hải sản, đậu phộng, trứng, sữa/lactose, hạt, đậu nành, cam quýt, caffeine…) trong công thức này trước khi gửi Admin kiểm duyệt.
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-sand-border bg-cream px-6 py-3.5 text-sm font-extrabold text-sage transition hover:border-forest hover:text-forest disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              Làm mới form
            </button>
            <button
              type="submit"
              disabled={submitting || !allergenConfirmed}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-crimson py-3.5 text-sm font-extrabold text-white transition hover:bg-crimson-deep disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Đang gửi duyệt…' : 'Gửi đóng góp duyệt'}
            </button>
          </div>
        </form>
      ) : (
        /* TAB 2: TRANG THEO DÕI PENDING / APPROVED / REJECTED (US-09) */
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-black text-forest">Bài đóng góp của bạn</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMineFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    mineFilter === st
                      ? 'bg-forest text-white'
                      : 'border border-sand-border bg-cream text-forest hover:bg-pop-mint'
                  }`}
                >
                  {st === 'ALL'
                    ? `Tất cả (${myDishes.length})`
                    : st === 'PENDING'
                      ? 'Chờ duyệt'
                      : st === 'APPROVED'
                        ? 'Đã duyệt'
                        : 'Bị từ chối'}
                </button>
              ))}
            </div>
          </div>

          {loadingMine ? (
            <p className="py-8 text-center text-sm text-sage">Đang tải danh sách bài đăng…</p>
          ) : filteredMine.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-border bg-cream p-8 text-center text-sm text-sage">
              Chưa có bài đóng góp nào ở mục này.{' '}
              <button type="button" onClick={() => setTab('FORM')} className="font-extrabold text-crimson hover:underline">
                Đăng công thức đầu tiên →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMine.map((d) => (
                <div key={d.id} className="rounded-2xl border border-sand-border bg-cream p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {d.imageUrl && (
                        <img
                          src={d.imageUrl}
                          alt={d.name}
                          className="h-16 w-16 shrink-0 rounded-xl border border-sand-border object-cover"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-forest border border-sand-border">
                            {d.itemType === 'DRINK' ? '🧋 Đồ uống' : '🍽️ Món ăn'}
                          </span>
                          {d.status === 'PENDING' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-health-warn-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-warn border border-health-warn-border">
                              <Clock className="h-3 w-3" /> PENDING — Chờ duyệt
                            </span>
                          )}
                          {d.status === 'APPROVED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-health-safe-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-safe border border-health-safe-border">
                              <CheckCircle2 className="h-3 w-3" /> APPROVED — Đã công khai
                            </span>
                          )}
                          {d.status === 'REJECTED' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-health-danger-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-danger border border-health-danger-border">
                              <XCircle className="h-3 w-3" /> REJECTED — Bị từ chối
                            </span>
                          )}
                        </div>
                        <h3 className="font-display mt-1 text-xl font-black text-forest">{d.name}</h3>
                        <p className="text-xs text-sage">
                          Giá tự làm: <b className="text-forest">{formatVnd(d.estimatedCookPriceVnd)}</b>
                          {d.detectedAllergens.length > 0 && ` • Dị ứng: ${d.detectedAllergens.join(', ')}`}
                        </p>
                      </div>
                    </div>

                    {d.status === 'APPROVED' && (
                      <Link
                        to={`/dishes/${d.id}`}
                        className="rounded-full bg-forest px-4 py-2 text-xs font-extrabold text-white hover:bg-forest-deep"
                      >
                        Xem bài đăng →
                      </Link>
                    )}
                  </div>

                  {d.status === 'REJECTED' && d.rejectReason && (
                    <div className="mt-3 rounded-xl border border-health-danger-border bg-health-danger-bg px-3.5 py-2.5 text-xs font-semibold text-health-danger">
                      <b>Lý do từ chối từ Admin:</b> {d.rejectReason}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmSubmitOpen}
        variant="primary"
        title="Xác nhận gửi món lên kiểm duyệt?"
        description={`Món "${name.trim()}" (${itemType === 'DRINK' ? 'Đồ uống' : 'Món ăn'}) • Giá tự nấu ước tính: ${formatVnd(totalCookPriceVnd)} • ${ingredients.length} nguyên liệu • ${cleanSteps.length} bước thực hiện. Bài sẽ được gửi với trạng thái PENDING chờ Admin duyệt.`}
        confirmLabel="Gửi kiểm duyệt"
        cancelLabel="Xem lại"
        busy={submitting}
        onConfirm={executeSubmitDish}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        variant="danger"
        title="Làm mới biểu mẫu đóng góp?"
        description="Toàn bộ tên món, ảnh đã tải, nguyên liệu và các bước thực hiện bạn vừa nhập sẽ bị xóa sạch."
        confirmLabel="Làm mới form"
        cancelLabel="Giữ lại"
        onConfirm={() => {
          resetFormFields();
          setSuccessMsg('');
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={confirmRemoveImgOpen}
        variant="danger"
        title="Gỡ ảnh món đã tải lên?"
        description="Ảnh xem trước hiện tại sẽ bị gỡ khỏi biểu mẫu. Bạn có thể tải ảnh khác bất kỳ lúc nào."
        confirmLabel="Gỡ ảnh"
        cancelLabel="Giữ lại"
        onConfirm={() => {
          setImageUrl(null);
          if (imageInputRef.current) imageInputRef.current.value = '';
          setConfirmRemoveImgOpen(false);
        }}
        onCancel={() => setConfirmRemoveImgOpen(false)}
      />
    </section>
  );
}
