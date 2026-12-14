import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, Bot, Maximize2, Send, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { aiApi, toApiError, type AiAssistResponse } from '../api/client';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

const QUICK_PROMPTS = [
  'Trời mưa, còn 45k, có trứng và hành',
  'Đau dạ dày, uống gì ấm dưới 30k',
  'Thay nước mắm bằng gì khi dị ứng hải sản?',
];

export function FloatingAiButton() {
  const { formatVnd } = useCurrency();
  const { allergyTagIds, conditionTagIds } = useHealthProfile();

  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AiAssistResponse | null>(null);

  const ask = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setError('');
    setBusy(true);
    try {
      setResult(
        await aiApi.assist({
          prompt: clean,
          allergyTagIds,
          conditionTagIds,
        }),
      );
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
    <div className="fixed right-5 bottom-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="flex max-h-[78vh] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-[28px] border-2 border-forest bg-white shadow-2xl"
          >
            {/* Header Widget */}
            <div className="flex items-center justify-between bg-forest px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-pop text-forest">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold leading-tight">Trợ lý AI Culinova</p>
                  <p className="text-[10px] text-white/75">Tự lọc dị ứng 100% theo hồ sơ của bạn</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Link
                  to="/ai-assistant"
                  onClick={() => setOpen(false)}
                  title="Mở toàn trang Trợ lý AI"
                  className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <Maximize2 className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Đóng Trợ lý AI"
                  className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body Widget */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-4">
              {!result && !error && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-sage">
                    Hỏi nhanh ngân sách, nguyên liệu có sẵn hoặc cách thay thế gia vị:
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          setPrompt(q);
                          ask(q);
                        }}
                        className="rounded-2xl border border-sand-border bg-white px-3 py-2 text-left text-xs font-bold text-forest transition hover:bg-pop-honey"
                      >
                        💬 {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-2xl bg-health-danger-bg px-3 py-2 text-xs font-bold text-health-danger">
                  {error}
                </p>
              )}

              {result && (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-sand-border bg-white p-3 text-xs leading-relaxed text-forest whitespace-pre-line">
                    {result.reply}
                  </div>

                  {result.substitutions.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="flex items-center gap-1 text-[11px] font-extrabold text-forest uppercase">
                        <ArrowRightLeft className="h-3.5 w-3.5 text-crimson" /> Thay thế gia vị:
                      </p>
                      {result.substitutions.slice(0, 2).map((s, idx) => (
                        <div key={idx} className="rounded-xl border border-sand-border bg-white px-3 py-2 text-[11px]">
                          <span className="font-bold text-crimson line-through">{s.original}</span> →{' '}
                          <span className="font-extrabold text-badge-teal">{s.substitute}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {result.recommendedDishes.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-extrabold text-forest uppercase">Món gợi ý an toàn:</p>
                      {result.recommendedDishes.slice(0, 3).map((d) => (
                        <Link
                          key={d.id}
                          to={`/dishes/${d.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between rounded-xl border border-sand-border bg-white px-3 py-2 text-xs font-extrabold text-forest transition hover:border-forest"
                        >
                          <span className="truncate pr-2">{d.name}</span>
                          <span className="shrink-0 text-crimson">
                            {formatVnd(d.estimatedCookPriceVnd ?? d.eatOutMinPriceVnd)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Form Input */}
            <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-sand-border bg-white p-3">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="VD: Còn 40k, có trứng..."
                className="flex-1 rounded-full border border-sand-border bg-cream px-3.5 py-2 text-xs font-semibold text-forest outline-none focus:border-forest"
              />
              <button
                type="submit"
                disabled={busy || !prompt.trim()}
                aria-label="Gửi cho Trợ lý AI"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-crimson text-white transition hover:bg-crimson-deep disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nút tròn nổi ở góc dưới bên phải */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 400, damping: 24 }}
        aria-label={open ? 'Đóng Trợ lý AI' : 'Mở Trợ lý AI Culinova'}
        aria-expanded={open}
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-forest shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        style={{ backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </motion.button>
    </div>
  );
}

