import { useState, type FormEvent } from 'react';
import { ArrowRightLeft, Bot, Send, Sparkles } from 'lucide-react';
import { aiApi, toApiError, type AiAssistResponse } from '../api/client';
import { DishCard } from '../components/DishCard';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

const SAMPLE_PROMPTS = [
  'Trời mưa, còn 45k, nhà đang có trứng và hành',
  'Đau dạ dày, muốn uống gì ấm dưới 30k không caffeine',
  'Muốn ăn bữa trưa 50k không ăn hải sản, thay nước mắm bằng gì?',
  'Còn 35k, muốn tự nấu món gì nhanh gọn trong 20 phút',
];

export function AiAssistantPage() {
  const { formatVnd } = useCurrency();
  const { allergyTagIds, conditionTagIds } = useHealthProfile();

  const [prompt, setPrompt] = useState('');
  const [itemType, setItemType] = useState<'' | 'FOOD' | 'DRINK'>('');
  const [result, setResult] = useState<AiAssistResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ask = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setError('');
    setBusy(true);
    try {
      const res = await aiApi.assist({
        prompt: clean,
        itemType: itemType || undefined,
        allergyTagIds,
        conditionTagIds,
      });
      setResult(res);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(prompt);
  };

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-[28px] border border-sand-border bg-white p-6 md:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pop-purple px-3.5 py-1 text-xs font-extrabold text-forest">
          <Sparkles className="h-3.5 w-3.5" /> Trợ lý AI Culinova • Phase 2
        </span>
        <h1 className="font-display mt-2 text-3xl font-black text-forest md:text-4xl">
          Hỏi AI: Hôm nay ăn gì, thay gia vị gì?
        </h1>
        <p className="mt-1.5 text-sm text-sage">
          Nhập tự nhiên ngân sách, nguyên liệu có sẵn hoặc tình trạng sức khỏe — AI luôn áp dụng bộ lọc dị ứng 100% ({allergyTagIds.length} dị ứng, {conditionTagIds.length} bệnh lý đang bật).
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(['', 'FOOD', 'DRINK'] as const).map((t) => (
              <button
                key={t || 'ALL'}
                type="button"
                onClick={() => setItemType(t)}
                className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                  itemType === t ? 'bg-forest text-white' : 'border border-sand-border bg-cream text-forest hover:bg-pop-mint'
                }`}
              >
                {t === '' ? 'Tự động nhận diện' : t === 'FOOD' ? '🍽️ Chỉ Món ăn' : '🧋 Chỉ Đồ uống'}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='VD: "Trời mưa, còn 45k, có trứng và hành"'
              className="flex-1 rounded-full border-2 border-sand-border bg-cream px-5 py-3 text-sm font-semibold text-forest outline-none focus:border-forest focus:bg-white"
            />
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-crimson px-6 py-3 text-sm font-extrabold text-white transition hover:bg-crimson-deep disabled:opacity-50"
            >
              <Send className="h-4 w-4" /> {busy ? 'Đang suy nghĩ…' : 'Hỏi Trợ lý AI'}
            </button>
          </div>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setPrompt(sp);
                ask(sp);
              }}
              className="rounded-full border border-sand-border bg-cream px-3.5 py-1.5 text-xs font-bold text-forest transition hover:bg-pop-honey"
            >
              💬 {sp}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-sm font-bold text-health-danger">
            {error}
          </p>
        )}
      </div>

      {result && (
        <div className="space-y-6">
          {/* Câu trả lời từ AI */}
          <div className="rounded-[28px] border border-sand-border bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-extrabold text-forest">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-pop text-forest">
                  <Bot className="h-4 w-4" />
                </span>
                Gợi ý từ Trợ lý Culinova
              </span>
              <span className="rounded-full bg-cream px-3 py-1 text-[11px] font-bold text-sage border border-sand-border">
                Engine: {result.provider}
              </span>
            </div>

            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed font-medium text-forest">
              {result.reply}
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              {result.detectedBudgetVnd != null && (
                <span className="rounded-full bg-pop-honey px-3 py-1 font-extrabold text-forest">
                  💰 Ngân sách nhận diện: {formatVnd(result.detectedBudgetVnd)}
                </span>
              )}
              {result.detectedIngredients.map((i) => (
                <span key={i} className="rounded-full bg-pop-mint px-3 py-1 font-extrabold text-forest">
                  🥬 Có sẵn: {i}
                </span>
              ))}
            </div>
          </div>

          {/* Gợi ý thay thế gia vị / nguyên liệu */}
          {result.substitutions.length > 0 && (
            <div className="rounded-[28px] border border-sand-border bg-white p-6">
              <h2 className="font-display flex items-center gap-2 text-xl font-black text-forest">
                <ArrowRightLeft className="h-5 w-5 text-crimson" /> Gợi ý thay thế gia vị &amp; nguyên liệu thông minh
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {result.substitutions.map((s, idx) => (
                  <div key={idx} className="rounded-2xl border border-sand-border bg-cream p-4">
                    <p className="text-sm font-extrabold text-forest">
                      <span className="text-crimson line-through">{s.original}</span> →{' '}
                      <span className="text-badge-teal">{s.substitute}</span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-sage">{s.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Món ăn an toàn được gợi ý */}
          {result.recommendedDishes.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-display text-2xl font-black text-forest">Các món khớp yêu cầu &amp; an toàn</h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {result.recommendedDishes.map((d) => (
                  <DishCard key={d.id} dish={d} mode="COOK" />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

