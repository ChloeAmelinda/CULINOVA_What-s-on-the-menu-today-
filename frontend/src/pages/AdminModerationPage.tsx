import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Edit3,
  Flag,
  Lock,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  adminApi,
  toApiError,
  type AdminDishDto,
  type AdminIngredientDto,
  type ReportDto,
} from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

const REASON_LABELS: Record<string, string> = {
  WRONG_PRICE: 'Sai giá tiền',
  WRONG_ALLERGEN: 'Sai cảnh báo dị ứng',
  BAD_IMAGE: 'Ảnh mờ / sai món',
  SPAM: 'Spam / vi phạm',
};

export function AdminModerationPage() {
  const { user, loading: authLoading } = useAuth();
  const { formatVnd } = useCurrency();
  const { allergiesCatalog, conditionsCatalog } = useHealthProfile();

  const [tab, setTab] = useState<'DISHES' | 'REPORTS' | 'INGREDIENTS'>('DISHES');
  const [dishStatusFilter, setDishStatusFilter] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [reportStatusFilter, setReportStatusFilter] = useState<'OPEN' | 'RESOLVED' | 'DISMISSED' | 'ALL'>('OPEN');

  const [dishes, setDishes] = useState<AdminDishDto[]>([]);
  const [reports, setReports] = useState<ReportDto[]>([]);
  const [ingredients, setIngredients] = useState<AdminIngredientDto[]>([]);

  // Per-dish reject reason & representative flag
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const [repFlags, setRepFlags] = useState<Record<number, boolean>>({});
  // Per-report actions
  const [hideDishFlags, setHideDishFlags] = useState<Record<number, boolean>>({});
  const [lockAuthorFlags, setLockAuthorFlags] = useState<Record<number, boolean>>({});

  // Ingredient CRUD form
  const [editingIngId, setEditingIngId] = useState<number | null>(null);
  const [ingName, setIngName] = useState('');
  const [ingCategory, setIngCategory] = useState('Thịt');
  const [ingUnit, setIngUnit] = useState('g');
  const [ingPrice, setIngPrice] = useState('15000');
  const [ingTags, setIngTags] = useState<number[]>([]);

  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const isAdmin = user?.role === 'ADMIN';

  const loadDishes = () => {
    if (!isAdmin) return;
    adminApi.listDishes(dishStatusFilter).then(setDishes).catch((e) => setError(toApiError(e).message));
  };

  const loadReports = () => {
    if (!isAdmin) return;
    adminApi.listReports(reportStatusFilter).then(setReports).catch((e) => setError(toApiError(e).message));
  };

  const loadIngredients = () => {
    if (!isAdmin) return;
    adminApi.listIngredients().then(setIngredients).catch((e) => setError(toApiError(e).message));
  };

  useEffect(() => {
    if (isAdmin) loadDishes();
  }, [isAdmin, dishStatusFilter]);

  useEffect(() => {
    if (isAdmin) loadReports();
  }, [isAdmin, reportStatusFilter]);

  useEffect(() => {
    if (isAdmin) loadIngredients();
  }, [isAdmin]);

  if (authLoading) {
    return <div className="rounded-[28px] border border-sand-border bg-white p-10 text-center text-sm text-sage">Đang kiểm tra quyền truy cập…</div>;
  }

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl rounded-[28px] border border-sand-border bg-white p-8 text-center">
        <span className="inline-block rounded-full bg-badge-teal px-3.5 py-1 text-xs font-extrabold text-white">
          Khu vực Quản trị viên (ROLE_ADMIN)
        </span>
        <h1 className="font-display mt-3 text-3xl font-black text-forest">Cần tài khoản Admin</h1>
        <p className="mt-2 text-sm text-sage">
          Chỉ quản trị viên mới có quyền duyệt bài UGC, xử lý báo cáo vi phạm và quản lý danh mục nguyên liệu chuẩn.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/login" className="rounded-full bg-forest px-6 py-2.5 text-sm font-extrabold text-white hover:bg-forest-deep">
            Đăng nhập bằng tài khoản Admin
          </Link>
        </div>
      </section>
    );
  }

  const handleModerate = async (dish: AdminDishDto, nextStatus: 'APPROVED' | 'REJECTED') => {
    setError('');
    setNotice('');
    const reason = (reasons[dish.id] ?? '').trim();
    if (nextStatus === 'REJECTED' && reason.length < 10) {
      setError('BR-07: Khi từ chối bài đăng, bắt buộc nhập lý do tối thiểu 10 ký tự.');
      return;
    }
    setBusyId(dish.id);
    try {
      await adminApi.moderateDish(dish.id, {
        status: nextStatus,
        rejectReason: nextStatus === 'REJECTED' ? reason : undefined,
        isRepresentative: repFlags[dish.id] ?? dish.representative,
      });
      setNotice(
        nextStatus === 'APPROVED'
          ? `Đã duyệt công khai bài "${dish.name}"!`
          : `Đã từ chối bài "${dish.name}" kèm lý do cho tác giả.`,
      );
      loadDishes();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleReportAction = async (rep: ReportDto, nextStatus: 'RESOLVED' | 'DISMISSED') => {
    setError('');
    setNotice('');
    setBusyId(rep.id);
    try {
      const hideDish = nextStatus === 'RESOLVED' && Boolean(hideDishFlags[rep.id]);
      const lockAuthor = nextStatus === 'RESOLVED' && Boolean(lockAuthorFlags[rep.id]);
      await adminApi.handleReport(rep.id, { status: nextStatus, hideDish, lockAuthor });
      setNotice(
        `Đã xử lý báo cáo #${rep.id} (${nextStatus})${hideDish ? ' • Đã ẩn bài vi phạm' : ''}${lockAuthor ? ' • Đã khóa tài khoản tác giả' : ''}.`,
      );
      loadReports();
      loadDishes();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const resetIngForm = () => {
    setEditingIngId(null);
    setIngName('');
    setIngCategory('Thịt');
    setIngUnit('g');
    setIngPrice('15000');
    setIngTags([]);
  };

  const handleSaveIngredient = async () => {
    setError('');
    setNotice('');
    if (!ingName.trim()) return setError('Vui lòng nhập tên nguyên liệu.');
    try {
      const payload = {
        name: ingName.trim(),
        category: ingCategory.trim() || 'Khác',
        defaultUnit: ingUnit.trim() || 'g',
        referencePriceVnd: Math.max(0, Number(ingPrice) || 0),
        healthTagIds: ingTags,
      };
      if (editingIngId) {
        await adminApi.updateIngredient(editingIngId, payload);
        setNotice(`Đã cập nhật nguyên liệu "${payload.name}".`);
      } else {
        await adminApi.createIngredient(payload);
        setNotice(`Đã thêm nguyên liệu chuẩn "${payload.name}".`);
      }
      resetIngForm();
      loadIngredients();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const handleDeleteIngredient = async (ing: AdminIngredientDto) => {
    setError('');
    setNotice('');
    try {
      await adminApi.deleteIngredient(ing.id);
      setNotice(`Đã xóa nguyên liệu "${ing.name}".`);
      loadIngredients();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  const toggleIngTag = (id: number) => {
    setIngTags((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-badge-teal px-3.5 py-1 text-xs font-extrabold text-white">
            <ShieldCheck className="h-3.5 w-3.5" /> Bảng Kiểm duyệt Admin • WF-03B
          </span>
          <h1 className="font-display mt-2 text-3xl font-black text-forest md:text-4xl">Trung tâm Quản trị Culinova</h1>
        </div>

        {/* 3 Tab chuẩn WF-03B */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('DISHES')}
            className={`rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === 'DISHES' ? 'bg-forest text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-mint'
            }`}
          >
            Chờ duyệt ({dishes.filter((d) => d.status === 'PENDING').length})
          </button>
          <button
            type="button"
            onClick={() => setTab('REPORTS')}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === 'REPORTS' ? 'bg-crimson text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-rose'
            }`}
          >
            <Flag className="h-4 w-4" /> Báo cáo vi phạm ({reports.filter((r) => r.status === 'OPEN').length})
          </button>
          <button
            type="button"
            onClick={() => setTab('INGREDIENTS')}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-extrabold transition ${
              tab === 'INGREDIENTS' ? 'bg-badge-teal text-white' : 'border border-sand-border bg-white text-forest hover:bg-pop-mint'
            }`}
          >
            <Package className="h-4 w-4" /> Nguyên liệu chuẩn ({ingredients.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
          {error}
        </div>
      )}

      {/* ==================== TAB 1: DUYỆT / TỪ CHỐI BÀI UGC (BR-07) ==================== */}
      {tab === 'DISHES' && (
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-black text-forest">Hàng đợi kiểm duyệt món ăn &amp; đồ uống</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setDishStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    dishStatusFilter === st ? 'bg-forest text-white' : 'border border-sand-border bg-cream text-forest'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {dishes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-border bg-cream p-8 text-center text-sm text-sage">
              Không có bài đăng nào ở trạng thái {dishStatusFilter}.
            </div>
          ) : (
            <div className="space-y-4">
              {dishes.map((d) => {
                const reasonVal = reasons[d.id] ?? '';
                const canReject = reasonVal.trim().length >= 10;
                return (
                  <div key={d.id} className="rounded-2xl border border-sand-border bg-cream p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        {d.imageUrl && (
                          <img src={d.imageUrl} alt={d.name} className="h-20 w-20 rounded-xl border border-sand-border object-cover" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-forest border border-sand-border">
                              {d.itemType === 'DRINK' ? '🧋 Đồ uống' : '🍽️ Món ăn'} • {d.cuisineType}
                            </span>
                            <span className="rounded-full bg-lime-pop px-2.5 py-0.5 text-xs font-extrabold text-forest">
                              {d.status}
                            </span>
                            {d.representative && (
                              <span className="rounded-full bg-pop-purple px-2.5 py-0.5 text-xs font-extrabold text-forest">
                                Đại diện Vòng quay
                              </span>
                            )}
                          </div>
                          <h3 className="font-display mt-1.5 text-xl font-black text-forest">{d.name}</h3>
                          <p className="text-xs text-sage">
                            Tác giả: <b className="text-forest">{d.authorName}</b> ({d.authorEmail}) • Tự làm:{' '}
                            <b className="text-forest">{formatVnd(d.estimatedCookPriceVnd)}</b>
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                            {d.detectedAllergens.map((a) => (
                              <span key={a} className="rounded-full bg-health-danger-bg px-2.5 py-0.5 font-extrabold text-health-danger">
                                ⛔ Dị ứng: {a}
                              </span>
                            ))}
                            {d.detectedConditions.map((c) => (
                              <span key={c} className="rounded-full bg-health-warn-bg px-2.5 py-0.5 font-extrabold text-health-warn">
                                ⚠️ Bệnh lý: {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 rounded-full border border-sand-border bg-white px-3.5 py-1.5 text-xs font-bold text-forest">
                        <input
                          type="checkbox"
                          checked={repFlags[d.id] ?? d.representative}
                          onChange={(e) => setRepFlags((p) => ({ ...p, [d.id]: e.target.checked }))}
                          className="accent-forest"
                        />
                        Đưa vào Vòng quay đại diện
                      </label>
                    </div>

                    {/* Ô lý do từ chối (bắt buộc >= 10 ký tự theo BR-07) */}
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-sage">
                        <span>Lý do từ chối (Bắt buộc ≥ 10 ký tự nếu bấm Từ chối — BR-07):</span>
                        <span className={canReject ? 'text-health-safe' : 'text-health-danger'}>
                          {reasonVal.trim().length}/10 ký tự
                        </span>
                      </div>
                      <input
                        type="text"
                        value={reasonVal}
                        onChange={(e) => setReasons((p) => ({ ...p, [d.id]: e.target.value }))}
                        placeholder="VD: Giá nguyên liệu ước tính chưa hợp lý hoặc thiếu bước sơ chế..."
                        className="w-full rounded-full border border-sand-border bg-white px-4 py-2 text-sm text-forest outline-none focus:border-forest"
                      />
                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => handleModerate(d, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-health-safe px-5 py-2 text-xs font-extrabold text-white hover:opacity-90 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" /> DUYỆT (APPROVED)
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id || !canReject}
                          onClick={() => handleModerate(d, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-crimson px-5 py-2 text-xs font-extrabold text-white hover:bg-crimson-deep disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <X className="h-4 w-4" /> TỪ CHỐI (REJECTED)
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: XỬ LÝ BÁO CÁO VI PHẠM (US-12) ==================== */}
      {tab === 'REPORTS' && (
        <div className="space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-black text-forest">Báo cáo vi phạm từ cộng đồng</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['OPEN', 'RESOLVED', 'DISMISSED', 'ALL'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReportStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    reportStatusFilter === st ? 'bg-crimson text-white' : 'border border-sand-border bg-cream text-forest'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sand-border bg-cream p-8 text-center text-sm text-sage">
              Không có báo cáo nào ở trạng thái {reportStatusFilter}.
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="rounded-2xl border border-sand-border bg-cream p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-health-danger-bg px-2.5 py-0.5 text-xs font-extrabold text-health-danger">
                          {REASON_LABELS[r.reason] ?? r.reason}
                        </span>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-forest border border-sand-border">
                          {r.status}
                        </span>
                      </div>
                      <h3 className="font-display mt-1 text-xl font-black text-forest">
                        Món bị báo cáo: {r.dishName} ({r.dishStatus})
                      </h3>
                      <p className="text-xs text-sage">
                        Người báo cáo: <b className="text-forest">{r.reporterName}</b> ({r.reporterEmail}) • Tác giả món:{' '}
                        <b className="text-forest">{r.dishAuthorName}</b> {r.dishAuthorActive ? '(Đang hoạt động)' : '(Đã bị khóa)'}
                      </p>
                      {r.description && (
                        <p className="mt-2 rounded-xl bg-white p-3 text-sm text-forest border border-sand-border">
                          &ldquo;{r.description}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  {r.status === 'OPEN' && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand-border pt-3">
                      <div className="flex flex-wrap gap-4 text-xs font-bold text-forest">
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={Boolean(hideDishFlags[r.id])}
                            onChange={(e) => setHideDishFlags((p) => ({ ...p, [r.id]: e.target.checked }))}
                            className="accent-crimson"
                          />
                          Ẩn bài vi phạm (chuyển REJECTED)
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-health-danger">
                          <input
                            type="checkbox"
                            checked={Boolean(lockAuthorFlags[r.id])}
                            onChange={(e) => setLockAuthorFlags((p) => ({ ...p, [r.id]: e.target.checked }))}
                            className="accent-crimson"
                          />
                          <Lock className="h-3.5 w-3.5" /> Khóa tài khoản spam (`is_active = false`)
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleReportAction(r, 'DISMISSED')}
                          className="rounded-full border border-sand-border bg-white px-4 py-2 text-xs font-extrabold text-sage hover:text-forest"
                        >
                          Bỏ qua (DISMISSED)
                        </button>
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleReportAction(r, 'RESOLVED')}
                          className="rounded-full bg-crimson px-5 py-2 text-xs font-extrabold text-white hover:bg-crimson-deep"
                        >
                          Xác nhận xử lý (RESOLVED)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: CRUD NGUYÊN LIỆU CHUẨN (US-11) ==================== */}
      {tab === 'INGREDIENTS' && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          {/* Form Thêm / Sửa nguyên liệu */}
          <div className="h-fit space-y-4 rounded-[28px] border border-sand-border bg-white p-6">
            <h2 className="font-display text-xl font-black text-forest">
              {editingIngId ? `Sửa nguyên liệu #${editingIngId}` : 'Thêm nguyên liệu chuẩn mới'}
            </h2>
            <div className="space-y-3">
              <input
                type="text"
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="Tên nguyên liệu (VD: Hạt chia, Phô mai cheddar...)"
                className="w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-semibold text-forest"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={ingCategory}
                  onChange={(e) => setIngCategory(e.target.value)}
                  placeholder="Danh mục"
                  className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest"
                />
                <input
                  type="text"
                  value={ingUnit}
                  onChange={(e) => setIngUnit(e.target.value)}
                  placeholder="Đơn vị"
                  className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest"
                />
                <input
                  type="number"
                  min={0}
                  value={ingPrice}
                  onChange={(e) => setIngPrice(e.target.value)}
                  placeholder="Giá VNĐ"
                  className="rounded-full border border-sand-border bg-cream px-3 py-2 text-xs font-bold text-forest"
                />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-extrabold text-health-danger uppercase">Gắn nhãn Dị ứng (FORBIDDEN):</p>
                <div className="flex flex-wrap gap-1.5">
                  {allergiesCatalog.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleIngTag(t.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        ingTags.includes(t.id)
                          ? 'bg-health-danger text-white'
                          : 'border border-sand-border bg-cream text-forest'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-extrabold text-health-warn uppercase">Gắn nhãn Bệnh lý (WARNING):</p>
                <div className="flex flex-wrap gap-1.5">
                  {conditionsCatalog.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleIngTag(t.id)}
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        ingTags.includes(t.id)
                          ? 'bg-health-warn text-white'
                          : 'border border-sand-border bg-cream text-forest'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveIngredient}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-forest py-2.5 text-sm font-extrabold text-white hover:bg-forest-deep"
                >
                  <Plus className="h-4 w-4" /> {editingIngId ? 'Lưu cập nhật' : 'Thêm nguyên liệu'}
                </button>
                {editingIngId && (
                  <button
                    type="button"
                    onClick={resetIngForm}
                    className="rounded-full border border-sand-border px-4 py-2.5 text-xs font-bold text-sage"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Danh sách nguyên liệu chuẩn */}
          <div className="space-y-2.5 rounded-[28px] border border-sand-border bg-white p-6">
            <h2 className="font-display text-xl font-black text-forest">Danh mục nguyên liệu chuẩn ({ingredients.length})</h2>
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {ingredients.map((ing) => (
                <div
                  key={ing.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sand-border bg-cream px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-extrabold text-forest">
                      {ing.name}{' '}
                      <span className="text-xs font-semibold text-sage">
                        ({ing.category} • {formatVnd(ing.referencePriceVnd)}/{ing.defaultUnit})
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {ing.allergyTags.map((a) => (
                        <span key={a} className="rounded-full bg-health-danger-bg px-2 py-0.5 text-[10px] font-extrabold text-health-danger">
                          ⛔ {a}
                        </span>
                      ))}
                      {ing.conditionTags.map((c) => (
                        <span key={c} className="rounded-full bg-health-warn-bg px-2 py-0.5 text-[10px] font-extrabold text-health-warn">
                          ⚠ {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIngId(ing.id);
                        setIngName(ing.name);
                        setIngCategory(ing.category ?? 'Khác');
                        setIngUnit(ing.defaultUnit);
                        setIngPrice(String(Math.round(ing.referencePriceVnd)));
                        setIngTags(ing.healthTagIds);
                      }}
                      className="rounded-full border border-sand-border bg-white p-2 text-forest hover:bg-pop-mint"
                      aria-label="Sửa nguyên liệu"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteIngredient(ing)}
                      className="rounded-full border border-sand-border bg-white p-2 text-health-danger hover:bg-health-danger-bg"
                      aria-label="Xóa nguyên liệu"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
