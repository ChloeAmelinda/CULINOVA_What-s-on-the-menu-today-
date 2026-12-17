import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Camera,
  Check,
  CheckCircle2,
  HeartPulse,
  Info,
  Mail,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { toApiError, uploadApi, userApi } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import { OLIPOP_THEMES, type OlipopThemeOption, useTheme } from '../context/ThemeContext';
import type { CurrencyCode } from '../types/culinova';

const CLASSIC_THEMES = OLIPOP_THEMES.filter((t) => t.group === 'classic');
const HOLIDAY_THEMES = OLIPOP_THEMES.filter((t) => t.group === 'holiday');

function ThemeOptionCard({
  opt,
  active,
  onSelect,
}: {
  opt: OlipopThemeOption;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      title={opt.holidayHint ?? opt.label}
      className={`group relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 p-3.5 text-left transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
        active
          ? 'border-forest shadow-sm ring-2 ring-forest/15'
          : 'border-sand-border hover:border-forest/55'
      }`}
      style={{
        backgroundColor: active ? 'var(--surface-subtle)' : 'var(--surface-card)',
      }}
    >
      <div className="flex h-12 w-full overflow-hidden rounded-xl border border-sand-border/80 shadow-2xs">
        <span className="flex-1" style={{ backgroundColor: opt.bgHex }} />
        <span className="flex-1" style={{ backgroundColor: opt.heroHex }} />
        <span className="w-7" style={{ backgroundColor: opt.accentHex }} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="heading-ui flex items-center gap-1.5 truncate text-sm text-forest">
            {opt.emoji && <span aria-hidden="true">{opt.emoji}</span>}
            <span className="truncate">{opt.shortLabel}</span>
          </span>
        </div>
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
            active
              ? 'border-forest bg-forest text-white'
              : 'border-sand-border bg-transparent text-transparent group-hover:border-forest/40'
          }`}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </span>
      </div>
    </button>
  );
}

function HealthCatalogSkeleton() {
  return (
    <div aria-label="Đang tải danh mục sức khỏe" className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-sand-border p-4"
          style={{ backgroundColor: 'var(--surface-subtle)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="skeleton-shimmer h-8 w-8 rounded-xl" />
              <div className="skeleton-shimmer h-4 w-28 rounded-full" />
            </div>
            <div className="skeleton-shimmer h-5 w-5 rounded-full" />
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="skeleton-shimmer h-3 w-full rounded-full" />
            <div className="skeleton-shimmer h-3 w-3/4 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfilePage({ focusHealth = false }: { focusHealth?: boolean }) {
  const { user, updateUser } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const { theme, setTheme, colorMode, setColorMode } = useTheme();
  const {
    allergiesCatalog,
    conditionsCatalog,
    medicalDisclaimer,
    allergyTagIds,
    conditionTagIds,
    loading: healthLoading,
    saving: savingHealth,
    catalogError,
    reloadCatalog,
    saveProfile: saveHealthProfile,
  } = useHealthProfile();

  // Thông tin cá nhân
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [prefCurrency, setPrefCurrency] = useState<CurrencyCode>(
    (user?.preferredCurrency as CurrencyCode) || currency,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const [accountError, setAccountError] = useState('');

  // Hồ sơ sức khỏe
  const [selectedAllergies, setSelectedAllergies] = useState<number[]>(allergyTagIds);
  const [selectedConditions, setSelectedConditions] = useState<number[]>(conditionTagIds);
  const [confirmClearHealth, setConfirmClearHealth] = useState(false);
  const [healthNotice, setHealthNotice] = useState('');
  const [healthError, setHealthError] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setAvatarUrl(user.avatarUrl ?? null);
      if (
        user.preferredCurrency === 'VND' ||
        user.preferredCurrency === 'USD' ||
        user.preferredCurrency === 'JPY' ||
        user.preferredCurrency === 'KRW'
      ) {
        setPrefCurrency(user.preferredCurrency);
      }
    }
  }, [user]);

  useEffect(() => {
    setSelectedAllergies(allergyTagIds);
    setSelectedConditions(conditionTagIds);
  }, [allergyTagIds, conditionTagIds]);

  useEffect(() => {
    if (focusHealth) {
      document
        .getElementById('ho-so-suc-khoe-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusHealth]);

  const handleAvatarUpload = async (file: File | undefined) => {
    if (!file || !user) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setAccountError('');
    setAccountNotice('');
    if (file.size > 5 * 1024 * 1024) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setAccountError('Ảnh đại diện vượt quá 5MB.');
      return;
    }
    setUploadingAvatar(true);
    try {
      const up = await uploadApi.avatar(file);
      const updated = await userApi.updateProfile({
        fullName: fullName.trim() || user.fullName,
        avatarUrl: up.imageUrl,
        preferredCurrency: prefCurrency,
      });
      setAvatarUrl(updated.avatarUrl ?? up.imageUrl);
      updateUser(updated);
      setAccountNotice('Đã cập nhật ảnh đại diện mới!');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (e) {
      setAccountError(toApiError(e).message);
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmRemoveAvatar = async () => {
    if (!user) return;
    setAccountError('');
    setAccountNotice('');
    setRemovingAvatar(true);
    try {
      const updated = await userApi.updateProfile({
        fullName: fullName.trim() || user.fullName,
        avatarUrl: '',
        removeAvatar: true,
        preferredCurrency: prefCurrency,
      });
      setAvatarUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      updateUser(updated);
      setAccountNotice('Đã xóa ảnh đại diện khỏi tài khoản!');
      setConfirmRemoveAvatar(false);
    } catch (e) {
      setAccountError(toApiError(e).message);
      setConfirmRemoveAvatar(false);
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setAccountError('');
    setAccountNotice('');
    if (!fullName.trim()) {
      setAccountError('Vui lòng nhập họ tên.');
      return;
    }
    setSavingAccount(true);
    try {
      const updated = await userApi.updateProfile({
        fullName: fullName.trim(),
        avatarUrl,
        preferredCurrency: prefCurrency,
      });
      updateUser(updated);
      setCurrency(prefCurrency);
      setAccountNotice('Đã cập nhật thông tin hồ sơ cá nhân thành công!');
    } catch (err) {
      setAccountError(toApiError(err).message);
    } finally {
      setSavingAccount(false);
    }
  };

  const toggleTag = (id: number, list: number[], setter: (v: number[]) => void) => {
    setHealthNotice('');
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSaveHealth = async () => {
    setHealthError('');
    setHealthNotice('');
    try {
      await saveHealthProfile(selectedAllergies, selectedConditions);
      setHealthNotice(
        user
          ? 'Đã lưu Hồ sơ sức khỏe vào tài khoản! Bộ lọc dị ứng & cảnh báo bệnh lý đã tự động áp dụng.'
          : 'Đã lưu tạm Hồ sơ sức khỏe trên trình duyệt. Đăng nhập để đồng bộ vĩnh viễn.',
      );
    } catch {
      setHealthError('Không lưu được hồ sơ sức khỏe. Vui lòng thử lại.');
    }
  };

  const initialLetter = (user?.fullName || user?.email || 'C').trim().charAt(0).toUpperCase();
  const isAdmin = user?.role === 'ADMIN';
  const catalogLoading =
    !isAdmin &&
    !catalogError &&
    (healthLoading || (allergiesCatalog.length === 0 && conditionsCatalog.length === 0));

  return (
    <section className="mx-auto max-w-5xl space-y-8 pb-6">
      {/* Đầu trang */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest shadow-2xs">
            <UserIcon className="h-3.5 w-3.5" /> Không gian Cá nhân hóa Culinova
          </span>
          <h1 className="font-display mt-2.5 text-3xl font-black text-forest md:text-4xl">
            Hồ sơ Cá nhân
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-sage">
            Quản lý thông tin tài khoản, bảng màu giao diện yêu thích và hồ sơ dị ứng / bệnh lý nền của bạn.
          </p>
        </div>
      </header>

      {/* KHỐI TÀI KHOẢN & HÌNH ẢNH CÁ NHÂN */}
      <section aria-labelledby="profile-account-heading" className="surface-card p-6 md:p-8">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sand-border text-forest"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            <UserIcon className="h-5 w-5" />
          </span>
          <div>
            <h2 id="profile-account-heading" className="heading-ui text-xl text-forest md:text-2xl">
              Tài khoản &amp; Hình ảnh cá nhân
            </h2>
            <p className="text-xs text-sage">
              Cập nhật ảnh đại diện, tên hiển thị và đơn vị tiền tệ ưu tiên.
            </p>
          </div>
        </div>

        {user ? (
          <form
            onSubmit={handleSaveAccount}
            className="mt-6 grid gap-7 md:grid-cols-[190px_1fr] md:items-start"
          >
            {/* Cột Avatar & thao tác ảnh rõ ràng */}
            <div
              className="flex flex-col items-center gap-3.5 rounded-2xl border border-sand-border p-5"
              style={{ backgroundColor: 'var(--surface-subtle)' }}
            >
              <div className="relative h-28 w-28 overflow-hidden rounded-full bg-cream shadow-md ring-4 ring-lime-pop/85 ring-offset-2 ring-offset-[var(--surface-subtle)]">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-forest font-display text-4xl font-black text-white">
                    {initialLetter}
                  </div>
                )}
              </div>

              <div className="flex w-full flex-col items-center gap-2">
                <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-sand-border bg-white px-3.5 py-2 text-xs font-extrabold text-forest shadow-2xs transition hover:border-forest">
                  <Camera className="h-3.5 w-3.5 shrink-0" />
                  <span>{uploadingAvatar ? 'Đang tải…' : 'Đổi ảnh'}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingAvatar || removingAvatar}
                    onChange={(e) => {
                      const selected = e.target.files?.[0];
                      e.currentTarget.value = '';
                      void handleAvatarUpload(selected);
                    }}
                  />
                </label>

                {avatarUrl && (
                  <button
                    type="button"
                    disabled={uploadingAvatar || removingAvatar}
                    onClick={() => setConfirmRemoveAvatar(true)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-health-danger-border bg-health-danger-bg px-3.5 py-1.5 text-xs font-extrabold text-health-danger transition hover:opacity-90 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" /> Xóa ảnh
                  </button>
                )}
              </div>
            </div>

            {/* Cột thông tin định danh & Form 2 cột */}
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand-border px-3 py-1.5 font-bold text-forest"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <Mail className="h-3.5 w-3.5 text-sage" />
                  <span>{user.email}</span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand-border px-3 py-1.5 font-extrabold text-forest"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-health-safe" />
                  <span>
                    {user.authProvider === 'GOOGLE'
                      ? 'Đăng nhập Google'
                      : user.authProvider === 'BOTH'
                        ? 'Email + Google (Đã gộp)'
                        : 'Tài khoản Email'}
                  </span>
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand-border px-3 py-1.5 font-extrabold text-forest"
                  style={{ backgroundColor: 'var(--surface-subtle)' }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-badge-teal" aria-hidden="true" />
                  <span>Vai trò: {user.role}</span>
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold text-forest">
                  Tên hiển thị
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-sand-border bg-cream px-4 py-2.5 text-sm font-semibold text-forest outline-none transition focus:border-forest"
                  />
                </label>

                <label className="block text-sm font-bold text-forest">
                  Tiền tệ mặc định
                  <select
                    value={prefCurrency}
                    onChange={(e) => setPrefCurrency(e.target.value as CurrencyCode)}
                    className="mt-1.5 w-full rounded-2xl border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest outline-none transition focus:border-forest"
                  >
                    <option value="VND">VNĐ (₫)</option>
                    <option value="USD">USD ($)</option>
                    <option value="JPY">JPY (¥)</option>
                    <option value="KRW">KRW (₩)</option>
                  </select>
                </label>
              </div>

              {accountNotice && (
                <p className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-2.5 text-sm font-bold text-health-safe">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> {accountNotice}
                </p>
              )}
              {accountError && (
                <p
                  role="alert"
                  className="flex items-center gap-2 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-2.5 text-sm font-bold text-health-danger"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" /> {accountError}
                </p>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-forest-deep disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {savingAccount ? 'Đang lưu…' : 'Lưu thông tin cá nhân'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div
            className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-sand-border p-5"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            <div>
              <p className="heading-ui text-base text-forest">
                Bạn đang dùng chế độ Khách vãng lai (Guest)
              </p>
              <p className="mt-1 text-sm text-sage">
                Đăng nhập Google hoặc Email để hiển thị tên, ảnh đại diện và đồng bộ vĩnh viễn Hồ sơ sức khỏe của bạn.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/login"
                className="inline-flex min-h-[40px] items-center rounded-full bg-forest px-5 py-2 text-sm font-extrabold text-white transition hover:bg-forest-deep"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="inline-flex min-h-[40px] items-center rounded-full border-2 border-forest bg-white px-5 py-2 text-sm font-extrabold text-forest transition hover:bg-forest hover:text-white"
              >
                Đăng ký
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* KHỐI GIAO DIỆN & CHỦ ĐỀ (Tách rõ 2 nhóm: Olipop 4 & Ngày lễ 5, hết thẻ lẻ hàng cuối) */}
      <section aria-labelledby="profile-theme-heading" className="surface-card space-y-6 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sand-border bg-pop-purple text-forest">
              <Palette className="h-5 w-5" />
            </span>
            <div>
              <h2 id="profile-theme-heading" className="heading-ui text-xl text-forest md:text-2xl">
                Giao diện &amp; Chủ đề
              </h2>
              <p className="text-xs text-sage">
                Chuyển đổi chế độ Sáng/Tối/Hệ thống cùng 4 bảng màu Olipop và 5 chủ đề Ngày lễ.
              </p>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-full border border-sand-border p-1"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
            role="group"
            aria-label="Chế độ sáng tối"
          >
            {[
              { id: 'light' as const, label: 'Sáng', Icon: Sun },
              { id: 'dark' as const, label: 'Tối', Icon: Moon },
              { id: 'system' as const, label: 'Hệ thống', Icon: Monitor },
            ].map(({ id, label, Icon }) => {
              const active = colorMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setColorMode(id)}
                  aria-pressed={active}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    active ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-pop-mint/40'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Nhóm 1: Bảng màu Olipop (4) */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <h3 className="heading-ui text-xs tracking-wider text-sage uppercase">
              Bảng màu Olipop
            </h3>
            <span
              className="rounded-full border border-sand-border px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-forest"
              style={{ backgroundColor: 'var(--surface-subtle)' }}
            >
              {CLASSIC_THEMES.length}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            {CLASSIC_THEMES.map((opt) => (
              <ThemeOptionCard
                key={opt.id}
                opt={opt}
                active={theme === opt.id}
                onSelect={() => setTheme(opt.id)}
              />
            ))}
          </div>
        </div>

        {/* Nhóm 2: Chủ đề Ngày lễ (5) */}
        <div className="space-y-3 border-t border-sand-border/80 pt-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-sage" />
            <h3 className="heading-ui text-xs tracking-wider text-sage uppercase">
              Chủ đề Ngày lễ
            </h3>
            <span
              className="rounded-full border border-sand-border px-2 py-0.5 text-[11px] font-extrabold tabular-nums text-forest"
              style={{ backgroundColor: 'var(--surface-subtle)' }}
            >
              {HOLIDAY_THEMES.length}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {HOLIDAY_THEMES.map((opt) => (
              <ThemeOptionCard
                key={opt.id}
                opt={opt}
                active={theme === opt.id}
                onSelect={() => setTheme(opt.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* KHỐI HỒ SƠ SỨC KHỎE (Dị ứng + Bệnh lý nền + Skeleton loading + Miễn trừ y tế) */}
      <section
        id="ho-so-suc-khoe-section"
        aria-labelledby="profile-health-heading"
        className="surface-card space-y-6 p-6 md:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-health-danger-border bg-health-danger-bg text-health-danger">
              <HeartPulse className="h-5 w-5" />
            </span>
            <div>
              <h2 id="profile-health-heading" className="heading-ui text-xl text-forest md:text-2xl">
                Hồ sơ Sức khỏe (Dị ứng &amp; Bệnh lý)
              </h2>
              <p className="text-xs text-sage">
                Áp dụng đồng bộ cho cả Món ăn &amp; Đồ uống ở Trang chủ, Khám phá, Vòng quay và Trợ lý AI.
              </p>
            </div>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 rounded-full border border-sand-border px-4 py-2 text-xs font-extrabold text-forest transition hover:border-forest"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            Xem thực đơn đã lọc <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {catalogError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-semibold text-health-danger"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{catalogError}</span>
            </span>
            <button
              type="button"
              onClick={reloadCatalog}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-health-danger px-4 py-1.5 text-xs font-extrabold text-white transition hover:opacity-90"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Thử tải lại
            </button>
          </div>
        )}

        {isAdmin ? (
          <div
            className="flex items-start gap-3 rounded-2xl border border-sand-border p-4 text-sm text-sage"
            style={{ backgroundColor: 'var(--surface-subtle)' }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
            <p>
              Tài khoản Quản trị viên (ADMIN) không áp dụng bộ lọc sức khỏe cá nhân. Bạn có thể quản lý danh mục thẻ dị ứng &amp; bệnh lý trong trang Quản trị.
            </p>
          </div>
        ) : (
          <>
            {/* Dị ứng */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="heading-ui flex items-center gap-2 text-xs tracking-wider text-health-danger uppercase">
                  <Ban className="h-4 w-4" /> Dị ứng thực phẩm &amp; đồ uống (Lọc cứng 100%)
                </h3>
                {selectedAllergies.length > 0 && (
                  <span className="rounded-full border border-health-danger-border bg-health-danger-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-danger">
                    Đã chọn {selectedAllergies.length}
                  </span>
                )}
              </div>

              {catalogLoading ? (
                <HealthCatalogSkeleton />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {allergiesCatalog.map((tag) => {
                    const active = selectedAllergies.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag.id, selectedAllergies, setSelectedAllergies)}
                        className={`group flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                          active
                            ? 'border-health-danger bg-health-danger-bg shadow-2xs'
                            : 'border-sand-border hover:border-forest/50'
                        }`}
                        style={active ? undefined : { backgroundColor: 'var(--surface-subtle)' }}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            active
                              ? 'border-health-danger bg-health-danger text-white'
                              : 'border-sand-border bg-white text-health-danger'
                          }`}
                        >
                          <Ban className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="heading-ui text-sm text-forest">{tag.name}</span>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                active
                                  ? 'bg-health-danger text-white'
                                  : 'border border-sand-border bg-white text-sage'
                              }`}
                            >
                              {active && <Check className="h-3 w-3 stroke-[3]" />}
                              {active ? 'Đang lọc' : 'Chọn'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-sage">
                            {tag.warningMessage}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bệnh lý nền */}
            <div className="space-y-3 border-t border-sand-border/80 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="heading-ui flex items-center gap-2 text-xs tracking-wider text-health-warn uppercase">
                  <AlertTriangle className="h-4 w-4" /> Bệnh lý nền (Cảnh báo mềm — Đèn vàng)
                </h3>
                {selectedConditions.length > 0 && (
                  <span className="rounded-full border border-health-warn-border bg-health-warn-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-warn">
                    Đã chọn {selectedConditions.length}
                  </span>
                )}
              </div>

              {catalogLoading ? (
                <HealthCatalogSkeleton />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {conditionsCatalog.map((tag) => {
                    const active = selectedConditions.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag.id, selectedConditions, setSelectedConditions)}
                        className={`group flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition-[border-color,background-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                          active
                            ? 'border-health-warn bg-health-warn-bg shadow-2xs'
                            : 'border-sand-border hover:border-forest/50'
                        }`}
                        style={active ? undefined : { backgroundColor: 'var(--surface-subtle)' }}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            active
                              ? 'border-health-warn bg-health-warn text-white'
                              : 'border-sand-border bg-white text-health-warn'
                          }`}
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="heading-ui text-sm text-forest">{tag.name}</span>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                active
                                  ? 'bg-health-warn text-white'
                                  : 'border border-sand-border bg-white text-sage'
                              }`}
                            >
                              {active && <Check className="h-3 w-3 stroke-[3]" />}
                              {active ? 'Cảnh báo' : 'Chọn'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-sage">
                            {tag.warningMessage}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {healthNotice && (
              <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{healthNotice}</span>
              </div>
            )}
            {healthError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{healthError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-border/80 pt-5">
              <button
                type="button"
                disabled={selectedAllergies.length === 0 && selectedConditions.length === 0}
                onClick={() => setConfirmClearHealth(true)}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-sand-border bg-white px-5 py-2 text-sm font-extrabold text-sage transition hover:border-health-danger hover:text-health-danger disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 className="h-4 w-4" />
                Xóa tất cả tag sức khỏe
              </button>

              <button
                type="button"
                disabled={savingHealth || catalogLoading}
                onClick={handleSaveHealth}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full bg-crimson px-6 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-crimson-deep disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {savingHealth ? 'Đang lưu…' : 'Lưu Hồ sơ sức khỏe'}
              </button>
            </div>
          </>
        )}

        <div
          className="flex items-start gap-2.5 rounded-2xl border border-sand-border p-4 text-xs leading-relaxed text-sage"
          style={{ backgroundColor: 'var(--surface-subtle)' }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          <p>
            <strong className="text-forest">Miễn trừ trách nhiệm y tế:</strong> {medicalDisclaimer}
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={confirmRemoveAvatar}
        variant="danger"
        title="Xóa ảnh đại diện?"
        description="Ảnh đại diện hiện tại sẽ bị gỡ khỏi tài khoản của bạn và trở về ký tự viết tắt mặc định."
        confirmLabel="Xóa ảnh"
        cancelLabel="Giữ lại"
        busy={removingAvatar}
        onConfirm={handleConfirmRemoveAvatar}
        onCancel={() => setConfirmRemoveAvatar(false)}
      />

      <ConfirmDialog
        open={confirmClearHealth}
        variant="danger"
        title="Xóa tất cả tag sức khỏe?"
        description={`Bạn sắp bỏ chọn ${selectedAllergies.length} thẻ dị ứng và ${selectedConditions.length} thẻ bệnh lý nền. Nhấn "Lưu Hồ sơ sức khỏe" sau đó để cập nhật lên tài khoản.`}
        confirmLabel="Xóa tất cả tag"
        cancelLabel="Hủy"
        onConfirm={() => {
          setSelectedAllergies([]);
          setSelectedConditions([]);
          setHealthError('');
          setHealthNotice(
            'Đã bỏ chọn tất cả tag sức khỏe. Nhấn "Lưu Hồ sơ sức khỏe" để lưu thay đổi.',
          );
          setConfirmClearHealth(false);
        }}
        onCancel={() => setConfirmClearHealth(false)}
      />
    </section>
  );
}
