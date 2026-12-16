import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bot,
  Maximize2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  aiApi,
  toApiError,
  type AiAssistResponse,
  type AiChatHistoryItem,
} from '../api/client';
import { ConfirmDialog } from './ConfirmDialog';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

interface WidgetMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  data?: AiAssistResponse;
}

const WIDGET_STORAGE_KEY = 'culinova_floating_ai_chat_v1';

const QUICK_PROMPTS = [
  'Hello! Bạn giúp được gì?',
  'Món nào đắt nhất?',
  'Trời mưa, còn 45k, có trứng và hành',
  'Đau dạ dày, uống gì ấm dưới 30k',
];

function loadWidgetMessages(): WidgetMessage[] {
  try {
    const raw = sessionStorage.getItem(WIDGET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WidgetMessage =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as WidgetMessage).id === 'string' &&
        ((item as WidgetMessage).role === 'user' || (item as WidgetMessage).role === 'assistant') &&
        typeof (item as WidgetMessage).text === 'string',
    );
  } catch {
    return [];
  }
}

export function FloatingAiButton() {
  const { formatVnd } = useCurrency();
  const { allergyTagIds, conditionTagIds } = useHealthProfile();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<WidgetMessage[]>(() => loadWidgetMessages());
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(WIDGET_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [open, messages, busy]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 36), 88)}px`;
  }, [prompt]);

  const ask = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || busy) return;

    setError('');
    const history: AiChatHistoryItem[] = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    const userMsg: WidgetMessage = {
      id: `wu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setBusy(true);

    try {
      const res = await aiApi.assist({
        prompt: clean,
        allergyTagIds,
        conditionTagIds,
        history,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `wa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'assistant',
          text: res.reply,
          data: res,
        },
      ]);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(prompt);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void ask(prompt);
    }
  };

  const handleConfirmReset = () => {
    setMessages([]);
    setError('');
    try {
      sessionStorage.removeItem(WIDGET_STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmClear(false);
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
            className="flex h-[500px] max-h-[78vh] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-[28px] border-2 border-forest bg-white shadow-2xl"
          >
            {/* Header Widget */}
            <div className="flex items-center justify-between bg-[#14433D] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime-pop text-[#14433D]">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-extrabold leading-tight">Trợ lý AI Culinova</p>
                  <p className="text-[10px] text-white/80">
                    Lọc {allergyTagIds.length} dị ứng • {conditionTagIds.length} bệnh lý
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmClear(true)}
                    title="Làm mới cuộc trò chuyện"
                    aria-label="Làm mới cuộc trò chuyện"
                    className="rounded-full p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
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
            <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-3.5">
              {messages.length === 0 ? (
                <div className="space-y-2.5 pt-1">
                  <div className="rounded-2xl border border-sand-border bg-white p-3 text-xs leading-relaxed text-forest">
                    Xin chào! Mình là trợ lý ẩm thực Culinova. Bạn muốn hỏi món ngon theo ngân sách, nguyên liệu có sẵn hay thay thế gia vị?
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={busy}
                        onClick={() => void ask(q)}
                        className="rounded-2xl border border-sand-border bg-white px-3 py-2 text-left text-xs font-bold text-forest transition hover:border-forest hover:bg-pop-honey"
                      >
                        💬 {q}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((m) => {
                    if (m.role === 'user') {
                      return (
                        <div key={m.id} className="flex justify-end">
                          <div className="max-w-[85%] break-words rounded-2xl rounded-br-sm bg-forest px-3.5 py-2 text-xs font-medium leading-relaxed text-white whitespace-pre-line">
                            {m.text}
                          </div>
                        </div>
                      );
                    }

                    const res = m.data;
                    return (
                      <div key={m.id} className="flex items-start gap-2">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-pop text-[#14433D]">
                          <Bot className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="break-words rounded-2xl rounded-tl-sm border border-sand-border bg-white p-3 text-xs leading-relaxed text-forest whitespace-pre-line">
                            {m.text}
                          </div>

                          {res && res.substitutions.length > 0 && (
                            <div className="space-y-1">
                              <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-forest">
                                <ArrowRightLeft className="h-3 w-3 text-crimson" /> Thay thế gia vị:
                              </p>
                              {res.substitutions.slice(0, 2).map((s, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-xl border border-sand-border bg-white px-2.5 py-1.5 text-[11px] text-forest"
                                >
                                  <span className="font-bold text-crimson line-through">{s.original}</span> →{' '}
                                  <span className="font-extrabold text-badge-teal">{s.substitute}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {res && res.recommendedDishes.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-extrabold uppercase text-sage">
                                Món gợi ý an toàn:
                              </p>
                              {res.recommendedDishes.slice(0, 3).map((d) => (
                                <Link
                                  key={d.id}
                                  to={`/dishes/${d.id}`}
                                  onClick={() => setOpen(false)}
                                  className="flex items-center justify-between rounded-xl border border-sand-border bg-white px-2.5 py-1.5 text-xs font-extrabold text-forest transition hover:border-forest"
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
                      </div>
                    );
                  })}
                </div>
              )}

              {busy && (
                <div className="flex items-start gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lime-pop text-[#14433D]">
                    <Bot className="h-3.5 w-3.5" />
                  </span>
                  <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-sand-border bg-white px-3 py-2 text-[11px] font-bold text-sage">
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest [animation-delay:-0.3s] motion-reduce:animate-none" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest [animation-delay:-0.15s] motion-reduce:animate-none" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest motion-reduce:animate-none" />
                    </span>
                    <span>Đang suy nghĩ...</span>
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-3 py-2 text-xs font-bold text-health-danger"
                >
                  {error}
                </p>
              )}

              <div ref={endRef} />
            </div>

            {/* Form Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2 border-t border-sand-border bg-white p-2.5"
            >
              <textarea
                ref={inputRef}
                rows={1}
                maxLength={500}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhắn tin... (Enter để gửi)"
                className="max-h-[88px] min-h-[36px] flex-1 resize-none rounded-2xl border border-sand-border bg-cream px-3 py-2 text-xs font-semibold text-forest outline-none focus:border-forest placeholder:text-sage"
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

      <ConfirmDialog
        open={confirmClear}
        variant="danger"
        title="Làm mới cuộc trò chuyện?"
        description="Toàn bộ tin nhắn trong khung chat nhanh này sẽ bị xóa."
        confirmLabel="Làm mới"
        cancelLabel="Giữ lại"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
