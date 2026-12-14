import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Plus, Search, Sparkles } from 'lucide-react';
import { ingredientApi, toApiError, type IngredientCatalogItem } from '../api/client';

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function IngredientPicker({
  catalog,
  selectedIds,
  onSelect,
  onCatalogAdded,
}: {
  catalog: IngredientCatalogItem[];
  selectedIds: number[];
  onSelect: (ing: IngredientCatalogItem) => void;
  onCatalogAdded: (ing: IngredientCatalogItem) => void;
}) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [showCustomForm, setShowCustomForm] = useState(false);

  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Gia vị');
  const [customUnit, setCustomUnit] = useState('thìa');
  const [customPrice, setCustomPrice] = useState('5000');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    catalog.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [catalog]);

  const filtered = useMemo(() => {
    const q = normalizeVi(query);
    return catalog.filter((item) => {
      if (activeCategory !== 'ALL' && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        normalizeVi(item.name).includes(q) ||
        normalizeVi(item.category || '').includes(q)
      );
    });
  }, [catalog, query, activeCategory]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleCreateCustom = async () => {
    setCreateError('');
    const trimmed = customName.trim();
    if (!trimmed) {
      setCreateError('Vui lòng nhập tên gia vị hoặc nguyên liệu.');
      return;
    }
    const priceNum = Number(customPrice);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setCreateError('Giá tham khảo phải từ 0 trở lên.');
      return;
    }

    setCreating(true);
    try {
      const created = await ingredientApi.create({
        name: trimmed,
        category: customCategory.trim() || 'Gia vị',
        defaultUnit: customUnit.trim() || 'phần',
        referencePriceVnd: priceNum,
      });
      onCatalogAdded(created);
      onSelect(created);
      setCustomName('');
      setShowCustomForm(false);
      setQuery('');
    } catch (err) {
      setCreateError(toApiError(err).message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-sand-border bg-white p-3.5 shadow-2xs">
      {/* Thanh tìm kiếm + nút mở form tự thêm gia vị */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sage" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh nguyên liệu, gia vị (VD: hành, tỏi, thịt bò)…"
            className="w-full rounded-full border border-sand-border bg-cream py-2 pr-4 pl-9 text-sm font-semibold text-forest outline-none focus:border-forest focus:bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCustomForm((v) => !v);
            if (!customName && query.trim()) setCustomName(query.trim());
            setCreateError('');
          }}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-forest bg-lime-pop px-4 py-2 text-xs font-extrabold text-[#14433D] transition hover:bg-lime-deep"
        >
          <Plus className="h-3.5 w-3.5" />
          Tự thêm gia vị / nguyên liệu
        </button>
      </div>

      {/* Form tạo nhanh gia vị / nguyên liệu mới */}
      {showCustomForm && (
        <div className="space-y-3 rounded-2xl border border-forest/30 bg-cream p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-forest">
              <Sparkles className="h-3.5 w-3.5 text-crimson" />
              Thêm gia vị / nguyên liệu mới vào danh mục
            </span>
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="text-xs font-bold text-sage hover:text-forest"
            >
              Đóng
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-sage">Tên gia vị / nguyên liệu *</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="VD: Ngò gai, Sả băm, Sa tế tôm…"
                className="mt-1 w-full rounded-xl border border-sand-border bg-white px-3 py-2 text-sm font-semibold text-forest outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-sage">Nhóm</label>
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Gia vị"
                className="mt-1 w-full rounded-xl border border-sand-border bg-white px-3 py-2 text-sm font-semibold text-forest outline-none focus:border-forest"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-sage">Đơn vị</label>
                <input
                  type="text"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  placeholder="thìa"
                  className="mt-1 w-full rounded-xl border border-sand-border bg-white px-2.5 py-2 text-sm font-semibold text-forest outline-none focus:border-forest"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-sage">Giá (đ)</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sand-border bg-white px-2.5 py-2 text-sm font-bold text-forest outline-none focus:border-forest"
                />
              </div>
            </div>
          </div>

          {createError && (
            <p className="text-xs font-bold text-health-danger">{createError}</p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleCreateCustom()}
              className="inline-flex items-center gap-1.5 rounded-full bg-forest px-5 py-2 text-xs font-extrabold text-white transition hover:bg-forest-deep disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {creating ? 'Đang lưu…' : 'Lưu & Thêm vào món'}
            </button>
          </div>
        </div>
      )}

      {/* Chip lọc nhóm nguyên liệu */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                active
                  ? 'bg-forest text-white'
                  : 'border border-sand-border bg-cream text-forest hover:border-forest/50'
              }`}
            >
              {cat === 'ALL' ? `Tất cả (${catalog.length})` : cat}
            </button>
          );
        })}
      </div>

      {/* Danh sách chọn thẻ gọn đẹp dễ nhìn */}
      <div className="grid max-h-60 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-sand-border bg-cream px-4 py-6 text-center text-xs text-sage">
            Không tìm thấy “{query}” trong danh mục chuẩn. Hãy bấm{' '}
            <strong className="text-forest">+ Tự thêm gia vị / nguyên liệu</strong> ở trên để thêm mới!
          </div>
        ) : (
          filtered.map((item) => {
            const added = selectedSet.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={added}
                onClick={() => onSelect(item)}
                className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                  added
                    ? 'cursor-default border-health-safe-border bg-health-safe-bg/60 opacity-85'
                    : 'border-sand-border bg-cream/70 hover:border-forest hover:bg-white'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-extrabold text-forest">{item.name}</span>
                    {item.category && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-sage border border-sand-border">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-sage">
                    <span>
                      ~{Math.round(item.referencePriceVnd).toLocaleString('vi-VN')}đ / {item.defaultUnit || 'phần'}
                    </span>
                    {item.allergyTags.length > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-health-danger">
                        <AlertTriangle className="h-3 w-3" /> {item.allergyTags.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    added ? 'bg-health-safe text-white' : 'bg-forest text-white'
                  }`}
                >
                  {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

