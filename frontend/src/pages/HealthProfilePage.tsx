import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Ban, CheckCircle2, HeartPulse, Info, Save } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useHealthProfile } from '../context/HealthProfileContext';

export function HealthProfilePage() {
  const { user } = useAuth();
  const {
    allergiesCatalog,
    conditionsCatalog,
    medicalDisclaimer,
    allergyTagIds,
    conditionTagIds,
    saving,
    catalogError,
    reloadCatalog,
    saveProfile,
  } = useHealthProfile();

  const [selectedAllergies, setSelectedAllergies] = useState<number[]>(allergyTagIds);
  const [selectedConditions, setSelectedConditions] = useState<number[]>(conditionTagIds);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedAllergies(allergyTagIds);
    setSelectedConditions(conditionTagIds);
  }, [allergyTagIds, conditionTagIds]);

  const toggle = (id: number, list: number[], setter: (v: number[]) => void) => {
    setSavedNotice('');
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSave = async () => {
    setError('');
    setSavedNotice('');
    try {
      await saveProfile(selectedAllergies, selectedConditions);
      setSavedNotice(
        user
          ? 'Đã lưu Hồ sơ sức khỏe vào tài khoản! Bộ lọc dị ứng & cảnh báo bệnh lý đã được kích hoạt tự động.'
          : 'Đã áp dụng Hồ sơ sức khỏe tạm trên trình duyệt này. Đăng nhập để lưu vĩnh viễn cho các lần sau.',
      );
    } catch {
      setError('Không lưu được hồ sơ sức khỏe. Vui lòng thử lại.');
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
            <HeartPulse className="h-3.5 w-3.5" /> An toàn thực phẩm • US-07 &amp; BR-04
          </span>
          <h1 className="font-display mt-2 text-4xl font-black text-forest">Hồ sơ Sức khỏe Cá nhân</h1>
          <p className="mt-1 text-sm text-sage">
            Áp dụng đồng bộ cho cả <b>Món ăn (FOOD)</b> và <b>Đồ uống (DRINK)</b> trên toàn bộ Culinova.
          </p>
        </div>
        {!user && (
          <Link
            to="/login"
            className="rounded-full border-2 border-forest bg-white px-4 py-2 text-xs font-extrabold text-forest transition hover:bg-forest hover:text-white"
          >
            Đăng nhập để đồng bộ tài khoản
          </Link>
        )}
      </div>

      {catalogError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
          <span>{catalogError}</span>
          <button
            type="button"
            onClick={reloadCatalog}
            className="rounded-full bg-health-danger px-4 py-1.5 text-xs font-extrabold text-white"
          >
            Thử tải lại
          </button>
        </div>
      )}

      {/* Nhóm 1: Dị ứng (Hard Filter) */}
      <div className="rounded-[28px] border border-sand-border bg-white p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-health-danger-bg text-health-danger">
            <Ban className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-black text-forest">Dị ứng thực phẩm &amp; đồ uống (Lọc cứng 100%)</h2>
            <p className="text-xs text-sage">
              Mọi món chứa thành phần đã chọn sẽ bị loại bỏ hoàn toàn khỏi Trang chủ, Bộ lọc và Vòng quay. Nếu bạn tìm trực tiếp, hệ thống bật cảnh báo đỏ + gợi ý 2–3 món thay thế an toàn (BR-08).
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {allergiesCatalog.map((tag) => {
            const active = selectedAllergies.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggle(tag.id, selectedAllergies, setSelectedAllergies)}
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

      {/* Nhóm 2: Bệnh lý nền (Soft Warning) */}
      <div className="rounded-[28px] border border-sand-border bg-white p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-health-warn-bg text-health-warn">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl font-black text-forest">Bệnh lý nền (Cảnh báo mềm — Đèn vàng)</h2>
            <p className="text-xs text-sage">
              Không ẩn món khỏi danh sách, nhưng gắn cờ đèn vàng cảnh báo cụ thể từng thành phần cần hạn chế.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {conditionsCatalog.map((tag) => {
            const active = selectedConditions.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggle(tag.id, selectedConditions, setSelectedConditions)}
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

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-3 text-sm font-bold text-health-safe">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setSelectedAllergies([]);
            setSelectedConditions([]);
            setSavedNotice('');
          }}
          className="rounded-full border-2 border-sand-border bg-white px-5 py-2.5 text-sm font-extrabold text-sage transition hover:border-forest hover:text-forest"
        >
          Xóa tất cả lựa chọn
        </button>

        <div className="flex items-center gap-3">
          <Link
            to="/explore"
            className="rounded-full border-2 border-forest bg-white px-5 py-2.5 text-sm font-extrabold text-forest transition hover:bg-pop-mint"
          >
            Xem thực đơn đã lọc
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-full bg-crimson px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-crimson-deep disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Đang lưu…' : 'Lưu Hồ sơ sức khỏe'}
          </button>
        </div>
      </div>

      {/* Tuyên bố miễn trừ y tế bắt buộc theo SRS (US-07 & Disclaimer 1) */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sand-border bg-white p-4 text-xs leading-relaxed text-sage">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
        <p>
          <strong className="text-forest">Miễn trừ trách nhiệm y tế:</strong> {medicalDisclaimer}
        </p>
      </div>
    </section>
  );
}

