import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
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
  Save,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { toApiError, uploadApi, userApi } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import { OLIPOP_THEMES, useTheme } from '../context/ThemeContext';
import type { CurrencyCode } from '../types/culinova';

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
      if (user.preferredCurrency === 'VND' || user.preferredCurrency === 'USD' || user.preferredCurrency === 'JPY' || user.preferredCurrency === 'KRW') {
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
      document.getElementById('ho-so-suc-khoe-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  return (
    <section className="mx-auto max-w-5xl space-y-8">
      {/* Đầu trang */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
            <UserIcon className="h-3.5 w-3.5" /> Không gian Cá nhân hóa Culinova
          </span>
          <h1 className="font-display mt-2 text-3xl font-black text-forest md:text-4xl">Hồ sơ Cá nhân</h1>
          <p className="mt-1 text-sm text-sage">
            Quản lý tên, ảnh đại diện, bảng màu giao diện yêu thích và hồ sơ dị ứng / bệnh lý nền của bạn.
          </p>
        </div>
      </div>

      {/* KHỐI 1: THÔNG TIN TÀI KHOẢN (Tên, Hình ảnh đã đăng nhập, Tiền tệ) */}
      <div className="rounded-[28px] border border-sand-border bg-white p-6 md:p-8">
        <h2 className="font-display text-2xl font-black text-forest">1. Tài khoản &amp; Hình ảnh cá nhân</h2>

        {user ? (
          <form onSubmit={handleSaveAccount} className="mt-5 grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
            {/* Avatar */}
            <div className="flex flex-col items-center gap-3">
              <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-lime-pop bg-cream shadow-sm">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={user.fullName} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-forest font-display text-4xl font-black text-white">
                    {initialLetter}
                  </div>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sand-border bg-cream px-3.5 py-1.5 text-xs font-extrabold text-forest transition hover:bg-pop-mint">
                <Camera className="h-3.5 w-3.5" />
                <span>{uploadingAvatar ? 'Đang tải…' : 'Đổi ảnh đại diện'}</span>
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
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-crimson hover:underline disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" /> Xóa ảnh
                </button>
              )}
            </div>

            {/* Thông tin & Form sửa */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1 font-bold text-forest border border-sand-border">
                  <Mail className="h-3.5 w-3.5" /> {user.email}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-pop-mint px-3 py-1 font-extrabold text-forest">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {user.authProvider === 'GOOGLE'
                    ? 'Đăng nhập Google'
                    : user.authProvider === 'BOTH'
                      ? 'Email + Google (Đã gộp)'
                      : 'Tài khoản Email'}
                </span>
                <span className="rounded-full bg-pop-honey px-3 py-1 font-extrabold text-forest">
                  Vai trò: {user.role}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold text-forest">
                  Tên hiển thị
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-semibold text-forest outline-none focus:border-forest"
                  />
                </label>

                <label className="block text-sm font-bold text-forest">
                  Tiền tệ mặc định
                  <select
                    value={prefCurrency}
                    onChange={(e) => setPrefCurrency(e.target.value as CurrencyCode)}
                    className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-bold text-forest outline-none focus:border-forest"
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
                <p role="alert" className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-2.5 text-sm font-bold text-health-danger">
                  {accountError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingAccount}
                className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-forest-deep disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingAccount ? 'Đang lưu…' : 'Lưu thông tin cá nhân'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-sand-border bg-cream p-5">
            <div>
              <p className="font-extrabold text-forest">Bạn đang dùng chế độ Khách vãng lai (Guest)</p>
              <p className="mt-1 text-sm text-sage">
                Đăng nhập Google hoặc Email để hiển thị tên, ảnh đại diện và lưu vĩnh viễn Hồ sơ sức khỏe của bạn.
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/login" className="rounded-full bg-forest px-5 py-2.5 text-sm font-extrabold text-white hover:bg-forest-deep">
                Đăng nhập
              </Link>
              <Link to="/register" className="rounded-full border-2 border-forest bg-white px-5 py-2.5 text-sm font-extrabold text-forest hover:bg-pop-mint">
                Đăng ký
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* KHỐI 2: CÀI ĐẶT BẢNG MÀU & CHẾ ĐỘ SÁNG TỐI */}
      <div className="rounded-[28px] border border-sand-border bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pop-purple text-forest">
              <Palette className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-black text-forest">2. Cài đặt Giao diện &amp; Ngày lễ</h2>
              <p className="text-xs text-sage">Chọn chế độ Sáng/Tối/Hệ thống và bảng màu Olipop hoặc chủ đề Ngày lễ.</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-sand-border bg-cream p-1" role="group" aria-label="Chế độ sáng tối">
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
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    active ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-pop-mint/40'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OLIPOP_THEMES.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                aria-pressed={active}
                className={`group relative flex flex-col gap-3 rounded-2xl border-2 p-4 text-left transition ${
                  active ? 'border-forest bg-cream shadow-sm' : 'border-sand-border bg-white hover:border-forest/60'
                }`}
              >
                <div className="flex h-14 w-full overflow-hidden rounded-xl border border-sand-border">
                  <span className="flex-1" style={{ backgroundColor: opt.bgHex }} />
                  <span className="flex-1" style={{ backgroundColor: opt.heroHex }} />
                  <span className="w-8" style={{ backgroundColor: opt.accentHex }} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-forest">{opt.label}</span>
                  {active && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-white">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* KHỐI 3: HỒ SƠ SỨC KHỎE (Dị ứng + Bệnh lý nền + Miễn trừ y tế) */}
      <div id="ho-so-suc-khoe-section" className="space-y-6 rounded-[28px] border border-sand-border bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-health-danger-bg text-health-danger">
              <HeartPulse className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-black text-forest">3. Hồ sơ Sức khỏe (Dị ứng &amp; Bệnh lý)</h2>
              <p className="text-xs text-sage">
                Áp dụng đồng bộ cho cả Món ăn (FOOD) &amp; Đồ uống (DRINK) ở Trang chủ, Khám phá, Vòng quay và Trợ lý AI.
              </p>
            </div>
          </div>
          <Link to="/explore" className="rounded-full border border-sand-border bg-cream px-4 py-2 text-xs font-extrabold text-forest hover:bg-pop-mint">
            Xem thực đơn đã lọc →
          </Link>
        </div>

        {catalogError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
            <span>{catalogError}</span>
            <button type="button" onClick={reloadCatalog} className="rounded-full bg-health-danger px-4 py-1.5 text-xs font-extrabold text-white">
              Thử tải lại
            </button>
          </div>
        )}

        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-health-danger uppercase">
            <Ban className="h-4 w-4" /> Dị ứng thực phẩm &amp; đồ uống (Lọc cứng 100%)
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {allergiesCatalog.map((tag) => {
              const active = selectedAllergies.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id, selectedAllergies, setSelectedAllergies)}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    active
                      ? 'border-health-danger bg-health-danger-bg text-health-danger'
                      : 'border-sand-border bg-cream text-forest hover:border-forest'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold">{tag.name}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${active ? 'bg-health-danger text-white' : 'bg-white text-sage'}`}>
                      {active ? 'Đang lọc 100%' : 'Chọn'}
                    </span>
                  </div>
                  <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-health-danger/90' : 'text-sage'}`}>
                    {tag.warningMessage}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-health-warn uppercase">
            <AlertTriangle className="h-4 w-4" /> Bệnh lý nền (Cảnh báo mềm — Đèn vàng)
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {conditionsCatalog.map((tag) => {
              const active = selectedConditions.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id, selectedConditions, setSelectedConditions)}
                  className={`rounded-2xl border-2 p-4 text-left transition ${
                    active
                      ? 'border-health-warn bg-health-warn-bg text-health-warn'
                      : 'border-sand-border bg-cream text-forest hover:border-forest'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold">{tag.name}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${active ? 'bg-health-warn text-white' : 'bg-white text-sage'}`}>
                      {active ? 'Đang cảnh báo' : 'Chọn'}
                    </span>
                  </div>
                  <p className={`mt-1 text-xs leading-relaxed ${active ? 'text-health-warn/90' : 'text-sage'}`}>
                    {tag.warningMessage}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {healthNotice && (
          <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{healthNotice}</span>
          </div>
        )}
        {healthError && (
          <div className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
            {healthError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={selectedAllergies.length === 0 && selectedConditions.length === 0}
            onClick={() => setConfirmClearHealth(true)}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-sand-border bg-white px-5 py-2.5 text-sm font-extrabold text-sage transition hover:border-crimson hover:text-crimson disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-4 w-4" />
            Xóa tất cả tag sức khỏe
          </button>

          <button
            type="button"
            disabled={savingHealth}
            onClick={handleSaveHealth}
            className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-deep disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingHealth ? 'Đang lưu…' : 'Lưu Hồ sơ sức khỏe'}
          </button>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-sand-border bg-cream p-4 text-xs leading-relaxed text-sage">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          <p>
            <strong className="text-forest">Miễn trừ trách nhiệm y tế:</strong> {medicalDisclaimer}
          </p>
        </div>
      </div>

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
          setHealthNotice('Đã bỏ chọn tất cả tag sức khỏe. Nhấn "Lưu Hồ sơ sức khỏe" để lưu thay đổi.');
          setConfirmClearHealth(false);
        }}
        onCancel={() => setConfirmClearHealth(false)}
      />
    </section>
  );
}

