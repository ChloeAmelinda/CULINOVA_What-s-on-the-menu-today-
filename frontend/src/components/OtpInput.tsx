import { useEffect, useRef } from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

/** Ô nhập OTP 6 số: tự nhảy ô, hỗ trợ dán và phím Backspace. */
export function OtpInput({ value, onChange, disabled }: Props) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const setAt = (i: number, d: string) => {
    const arr = [...digits];
    arr[i] = d;
    onChange(arr.join('').slice(0, 6));
  };

  return (
    <div className="flex justify-between gap-2.5" role="group" aria-label="Mã OTP 6 chữ số">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`Chữ số ${i + 1}`}
          className="h-14 w-full min-w-0 rounded-2xl border-2 border-sand-border bg-cream text-center text-2xl font-extrabold text-forest outline-none transition focus:border-forest focus:bg-white focus:ring-4 focus:ring-pop-mint disabled:opacity-50"
          onChange={(e) => {
            const c = e.target.value.replace(/\D/g, '').slice(-1);
            setAt(i, c);
            if (c && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
            if (t) {
              e.preventDefault();
              onChange(t);
              refs.current[Math.min(t.length, 5)]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}
