import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bot,
  HeartPulse,
  MessageSquarePlus,
  Send,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import {
  aiApi,
  toApiError,
  type AiAssistResponse,
  type AiChatHistoryItem,
} from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DishCard } from '../components/DishCard';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  data?: AiAssistResponse;
}

const STORAGE_KEY = 'culinova_ai_assistant_chat_v1';

const WELCOME_SUGGESTIONS = [
  'Hello! Bạn giúp được gì?',
  'Món nào đắt nhất?',
  'Món nào rẻ nhất?',
  'Trời mưa, còn 45k, có trứng và hành',
  'Đau dạ dày, uống gì ấm dưới 30k',
  'Thay nước mắm bằng gì khi dị ứng hải sản?',
];

function loadSavedMessages(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ChatMessage =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ChatMessage).id === 'string' &&
        ((item as ChatMessage).role === 'user' || (item as ChatMessage).role === 'assistant') &&
        typeof (item as ChatMessage).text === 'string',
    );
  } catch {
    return [];
  }
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function AiAssistantPage() {
  const { formatVnd } = useCurrency();
  const { allergyTagIds, conditionTagIds } = useHealthProfile();

  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSavedMessages());
  const [prompt, setPrompt] = useState('');
  const [itemType, setItemType] = useState<'' | 'FOOD' | 'DRINK'>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmNewChat, setConfirmNewChat] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Bỏ qua nếu sessionStorage bị đầy hoặc khóa
    }
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  // Tự giãn chiều cao textarea 1-4 dòng kiểu ChatGPT
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 120);
    el.style.height = `${nextHeight}px`;
  }, [prompt]);

  const sendMessage = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || busy) return;

    setError('');
    const history: AiChatHistoryItem[] = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.text,
    }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setBusy(true);

    try {
      const res = await aiApi.assist({
        prompt: clean,
        itemType: itemType || undefined,
        allergyTagIds,
        conditionTagIds,
        history,
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        text: res.reply,
        timestamp: new Date().toISOString(),
        data: res,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(prompt);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(prompt);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setError('');
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmNewChat(false);
  };

  return (
    <section className="mx-auto flex h-[calc(100vh-9.5rem)] min-h-[560px] max-w-5xl flex-col overflow-hidden rounded-[28px] border border-sand-border bg-white shadow-sm">
      {/* Header gọn kiểu ChatGPT + Trạng thái hồ sơ sức khỏe */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-sand-border bg-white px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lime-pop text-[#14433D] shadow-2xs">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-black text-forest sm:text-xl">
                Trợ lý AI Culinova
              </h1>
              <span className="hidden rounded-full bg-pop-purple px-2.5 py-0.5 text-[11px] font-extrabold text-forest sm:inline-flex sm:items-center sm:gap-1">
                <Sparkles className="h-3 w-3" /> Chat thông minh
              </span>
            </div>
            <p className="flex flex-wrap items-center gap-1.5 text-xs text-sage">
              <HeartPulse className="h-3.5 w-3.5 text-crimson" />
              <span>
                Đang lọc 100%: <b className="text-forest">{allergyTagIds.length}</b> dị ứng •{' '}
                <b className="text-forest">{conditionTagIds.length}</b> bệnh lý
              </span>
              <Link to="/profile" className="font-extrabold text-crimson hover:underline">
                Điều chỉnh
              </Link>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={messages.length === 0 || busy}
          onClick={() => setConfirmNewChat(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-sand-border bg-cream px-4 py-2 text-xs font-extrabold text-forest transition hover:border-forest hover:bg-pop-mint disabled:cursor-not-allowed disabled:opacity-45"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Cuộc trò chuyện mới
        </button>
      </header>

      {/* Khung tin nhắn cuộn */}
      <div className="flex-1 space-y-5 overflow-y-auto bg-cream px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-lime-pop text-[#14433D] shadow-sm">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="font-display mt-4 text-2xl font-black text-forest sm:text-3xl">
              Hôm nay bạn muốn ăn hay uống gì?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-sage">
              Trò chuyện tự nhiên như ChatGPT: hỏi giá món đắt/rẻ nhất, gợi ý theo ngân sách, nguyên liệu có sẵn trong tủ lạnh hoặc cách thay thế gia vị an toàn cho dị ứng.
            </p>

            <div className="mt-6 grid w-full gap-2.5 sm:grid-cols-2">
              {WELCOME_SUGGESTIONS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  disabled={busy}
                  onClick={() => void sendMessage(sp)}
                  className="group flex items-center justify-between gap-2 rounded-2xl border border-sand-border bg-white px-4 py-3 text-left text-xs font-bold text-forest transition hover:border-forest hover:bg-pop-honey/60"
                >
                  <span className="leading-snug">{sp}</span>
                  <Send className="h-3.5 w-3.5 shrink-0 text-sage transition group-hover:translate-x-0.5 group-hover:text-forest" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-4xl space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const res = msg.data;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end gap-2.5">
                    <div className="max-w-[82%] sm:max-w-[70%]">
                      <div className="break-words rounded-3xl rounded-br-md bg-forest px-4 py-3 text-sm font-medium leading-relaxed text-white shadow-xs whitespace-pre-line">
                        {msg.text}
                      </div>
                      <p className="mt-1 pr-1 text-right text-[10px] font-semibold text-sage">
                        {formatTime(msg.timestamp)}
                      </p>
                    </div>
                    <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sand-border bg-white text-forest">
                      <UserIcon className="h-4 w-4" />
                    </span>
                  </div>
                );
              }

              const hasBudget = res?.detectedBudgetVnd != null;
              const hasIngredients = (res?.detectedIngredients?.length ?? 0) > 0;
              const hasSubs = (res?.substitutions?.length ?? 0) > 0;
              const hasDishes = (res?.recommendedDishes?.length ?? 0) > 0;

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-pop text-[#14433D] shadow-2xs">
                    <Bot className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="rounded-3xl rounded-tl-md border border-sand-border bg-white px-4 py-3.5 shadow-2xs sm:px-5">
                      <p className="break-words whitespace-pre-line text-sm leading-relaxed font-medium text-forest">
                        {msg.text}
                      </p>

                      {(hasBudget || hasIngredients) && (
                        <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                          {hasBudget && res?.detectedBudgetVnd != null && (
                            <span className="rounded-full bg-pop-honey px-3 py-1 font-extrabold text-forest">
                              💰 Ngân sách: {formatVnd(res.detectedBudgetVnd)}
                            </span>
                          )}
                          {res?.detectedIngredients.map((ing) => (
                            <span key={ing} className="rounded-full bg-pop-mint px-3 py-1 font-extrabold text-forest">
                              🥬 Có sẵn: {ing}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {hasSubs && res && (
                      <div className="rounded-2xl border border-sand-border bg-white p-4">
                        <p className="flex items-center gap-1.5 text-xs font-black uppercase text-forest">
                          <ArrowRightLeft className="h-4 w-4 text-crimson" /> Gợi ý thay thế gia vị
                        </p>
                        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                          {res.substitutions.map((s, idx) => (
                            <div key={idx} className="rounded-xl border border-sand-border bg-cream p-3">
                              <p className="text-xs font-extrabold text-forest">
                                <span className="text-crimson line-through">{s.original}</span> →{' '}
                                <span className="text-badge-teal">{s.substitute}</span>
                              </p>
                              <p className="mt-1 text-[11px] leading-relaxed text-sage">{s.reason}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {hasDishes && res && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-black uppercase tracking-wide text-sage">
                          Món khớp yêu cầu &amp; an toàn ({res.recommendedDishes.length})
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {res.recommendedDishes.map((d) => (
                            <DishCard key={d.id} dish={d} mode="COOK" />
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="pl-1 text-[10px] font-semibold text-sage">
                      {formatTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}

            {busy && (
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-pop text-[#14433D]">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="inline-flex items-center gap-2 rounded-3xl rounded-tl-md border border-sand-border bg-white px-4 py-3 text-xs font-bold text-sage shadow-2xs">
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-forest [animation-delay:-0.3s] motion-reduce:animate-none" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-forest [animation-delay:-0.15s] motion-reduce:animate-none" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-forest motion-reduce:animate-none" />
                  </span>
                  <span>Đang suy nghĩ...</span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-3 text-xs font-bold text-health-danger"
              >
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Thanh nhập kiểu ChatGPT ở đáy */}
      <form onSubmit={handleSubmit} className="border-t border-sand-border bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: '', label: 'Tự động' },
              { id: 'FOOD', label: '🍽️ Món ăn' },
              { id: 'DRINK', label: '🧋 Đồ uống' },
            ] as const).map((chip) => (
              <button
                key={chip.id || 'AUTO'}
                type="button"
                onClick={() => setItemType(chip.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                  itemType === chip.id
                    ? 'bg-forest text-white'
                    : 'border border-sand-border bg-cream text-forest hover:bg-pop-mint'
                }`}
              >
                {chip.label}
              </button>
            ))}
            <span className="ml-auto hidden text-[11px] font-semibold text-sage sm:inline">
              Enter để gửi • Shift+Enter xuống dòng
            </span>
          </div>

          <div className="flex items-end gap-2 rounded-3xl border-2 border-sand-border bg-cream px-3 py-2 focus-within:border-forest">
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={500}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='Nhắn tin với Trợ lý Culinova… VD: "Trời mưa, còn 45k, có trứng và hành"'
              className="max-h-[120px] min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm font-medium text-forest outline-none placeholder:text-sage"
            />
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-crimson text-white transition hover:bg-crimson-deep disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmNewChat}
        variant="danger"
        title="Bắt đầu cuộc trò chuyện mới?"
        description="Toàn bộ tin nhắn trong cuộc trò chuyện hiện tại sẽ được xóa để mở phiên mới."
        confirmLabel="Tạo mới"
        cancelLabel="Giữ lại"
        onConfirm={handleClearChat}
        onCancel={() => setConfirmNewChat(false)}
      />
    </section>
  );
}
