import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { currencyApi, type RateItem } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { CurrencyCode } from '../types/culinova';

const STORAGE_KEY = 'culinova.currency';
const FALLBACK_RATES: Record<CurrencyCode, number> = {
  VND: 1,
  USD: 25400,
  JPY: 165,
  KRW: 18.5,
};
const LOCALE: Record<CurrencyCode, string> = {
  VND: 'vi-VN',
  USD: 'en-US',
  JPY: 'ja-JP',
  KRW: 'ko-KR',
};

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  rates: Record<CurrencyCode, number>;
  updatedAt: string | null;
  pppDisclaimer: string;
  formatVnd: (vnd: number | null | undefined) => string;
  toVnd: (displayAmount: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode | null;
    return saved && saved in FALLBACK_RATES ? saved : 'VND';
  });
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(FALLBACK_RATES);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [pppDisclaimer, setPppDisclaimer] = useState('Giá tham khảo quy đổi từ thị trường Việt Nam');

  useEffect(() => {
    if (authLoading || user?.role === 'ADMIN') return;
    currencyApi
      .getRates()
      .then((res) => {
        const next = { ...FALLBACK_RATES };
        let latest: string | null = null;
        res.rates.forEach((r: RateItem) => {
          if (r.currencyCode in next) {
            next[r.currencyCode] = Number(r.rateToVnd);
            if (!latest || r.updatedAt > latest) latest = r.updatedAt;
          }
        });
        setRates(next);
        setUpdatedAt(latest);
        if (res.pppDisclaimer) setPppDisclaimer(res.pppDisclaimer);
      })
      .catch(() => {
        // giữ tỷ giá fallback nếu backend chưa sẵn sàng
      });
  }, [authLoading, user?.role]);

  const setCurrency = useCallback((c: CurrencyCode) => {
    localStorage.setItem(STORAGE_KEY, c);
    setCurrencyState(c);
  }, []);

  // BR-01: Giá_hiển_thị = Giá_VNĐ / rate_to_vnd(C); USD làm tròn 2 số thập phân, VND/JPY/KRW làm tròn số nguyên
  const formatVnd = useCallback(
    (vnd: number | null | undefined) => {
      if (vnd == null) return '—';
      const rate = rates[currency] || 1;
      const converted = vnd / rate;
      const isDecimal = currency === 'USD';
      return new Intl.NumberFormat(LOCALE[currency], {
        style: 'currency',
        currency,
        minimumFractionDigits: isDecimal ? 2 : 0,
        maximumFractionDigits: isDecimal ? 2 : 0,
      }).format(converted);
    },
    [currency, rates],
  );

  const toVnd = useCallback(
    (displayAmount: number) => {
      const rate = rates[currency] || 1;
      return Math.round(displayAmount * rate);
    },
    [currency, rates],
  );

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, rates, updatedAt, pppDisclaimer, formatVnd, toVnd }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency phải được dùng trong CurrencyProvider');
  return ctx;
}

