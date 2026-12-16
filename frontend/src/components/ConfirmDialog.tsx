import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, HelpCircle, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const EASE_OUT = [0, 0, 0.2, 1] as const;

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const shouldReduceMotion = useReducedMotion();
  const titleId = useId();
  const descId = useId();
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, busy, onCancel]);

  const isDanger = variant === 'danger';

  const content = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-dialog-backdrop"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) {
              onCancel();
            }
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { type: 'spring', stiffness: 420, damping: 30 }
            }
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-sand-border bg-white p-6 text-forest shadow-2xl transition-colors duration-300 sm:p-7"
          >
            {/* Dải trang trí trên cùng chuẩn Olipop */}
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-0 h-1.5 ${
                isDanger
                  ? 'bg-gradient-to-r from-[#E50046] via-[#FF6B9D] to-[#FB923C]'
                  : 'bg-gradient-to-r from-[#14433D] via-[#007B66] to-[#A6EC62]'
              }`}
            />

            {/* Nút đóng góc phải */}
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              aria-label="Đóng hộp thoại"
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-sand-border bg-cream text-sage transition hover:border-forest hover:text-forest disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-4 pr-7">
              <div
                aria-hidden="true"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                  isDanger
                    ? 'border-health-danger-border bg-health-danger-bg text-health-danger'
                    : 'border-health-safe-border bg-health-safe-bg text-health-safe'
                }`}
              >
                {isDanger ? (
                  <AlertTriangle className="h-6 w-6" />
                ) : (
                  <HelpCircle className="h-6 w-6" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <h2
                  id={titleId}
                  className="font-display text-xl leading-snug font-black text-forest sm:text-2xl"
                >
                  {title}
                </h2>
                <p id={descId} className="text-sm leading-relaxed font-medium text-sage">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap-reverse items-center justify-end gap-2.5">
              <button
                ref={cancelBtnRef}
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="min-h-[42px] cursor-pointer rounded-full border border-sand-border bg-cream px-5 py-2 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
              >
                {cancelLabel}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void onConfirm()}
                className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2 text-xs font-extrabold text-white shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:text-sm ${
                  isDanger
                    ? 'bg-crimson hover:bg-crimson-deep'
                    : 'bg-forest hover:bg-forest-deep'
                }`}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{busy ? 'Đang xử lý...' : confirmLabel}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body);
  }
  return content;
}
