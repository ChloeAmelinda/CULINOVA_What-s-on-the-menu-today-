import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type OlipopThemeId =
  | 'berry'
  | 'mint'
  | 'peach'
  | 'lavender'
  | 'halloween'
  | 'christmas'
  | 'lunar-new-year'
  | 'mid-autumn'
  | 'valentine';

export type ColorMode = 'light' | 'dark' | 'system';

export interface OlipopThemeOption {
  id: OlipopThemeId;
  group: 'classic' | 'holiday';
  emoji?: string;
  label: string;
  shortLabel: string;
  bgHex: string;
  heroHex: string;
  accentHex: string;
  holidayHint?: string;
}

export const OLIPOP_THEMES: OlipopThemeOption[] = [
  { id: 'berry', group: 'classic', label: 'Berry Classic (Olipop)', shortLabel: 'Berry', bgHex: '#FFF9F2', heroHex: '#E50046', accentHex: '#A6EC62' },
  { id: 'mint', group: 'classic', label: 'Mint Breeze (Bạc hà)', shortLabel: 'Mint', bgHex: '#F2FBF6', heroHex: '#14433D', accentHex: '#A6EC62' },
  { id: 'peach', group: 'classic', label: 'Peach Sorbet (Cam đào)', shortLabel: 'Peach', bgHex: '#FFF6EC', heroHex: '#C2410C', accentHex: '#FDE68A' },
  { id: 'lavender', group: 'classic', label: 'Lavender Pop (Oải hương)', shortLabel: 'Lavender', bgHex: '#FAF5FF', heroHex: '#581C87', accentHex: '#86EFAC' },
  {
    id: 'halloween',
    group: 'holiday',
    emoji: '🎃',
    label: 'Halloween (Đêm Bí Ngô)',
    shortLabel: 'Halloween',
    bgHex: '#FFF5EB',
    heroHex: '#EA580C',
    accentHex: '#C084FC',
    holidayHint: 'Không khí lễ hội ma quái với cam bí ngô & tím huyền bí',
  },
  {
    id: 'christmas',
    group: 'holiday',
    emoji: '🎄',
    label: 'Christmas (Giáng Sinh An Lành)',
    shortLabel: 'Giáng Sinh',
    bgHex: '#FFF8F6',
    heroHex: '#B91C1C',
    accentHex: '#22C55E',
    holidayHint: 'Sắc đỏ hộp quà & xanh thông Noel rộn ràng',
  },
  {
    id: 'lunar-new-year',
    group: 'holiday',
    emoji: '🧧',
    label: 'Lunar New Year (Tết Nguyên Đán)',
    shortLabel: 'Tết Việt',
    bgHex: '#FFFBF0',
    heroHex: '#D91B2C',
    accentHex: '#FACC15',
    holidayHint: 'Sắc đỏ bao lì xì & vàng hoa mai khai xuân',
  },
  {
    id: 'mid-autumn',
    group: 'holiday',
    emoji: '🏮',
    label: 'Mid-Autumn (Trung Thu Ánh Trăng)',
    shortLabel: 'Trung Thu',
    bgHex: '#F6F7FF',
    heroHex: '#312E81',
    accentHex: '#FBBF24',
    holidayHint: 'Đêm rằm chàm sâu & ánh vàng lồng đèn đoàn viên',
  },
  {
    id: 'valentine',
    group: 'holiday',
    emoji: '💘',
    label: 'Valentine (Ngọt Ngào)',
    shortLabel: 'Valentine',
    bgHex: '#FFF5F7',
    heroHex: '#DB2777',
    accentHex: '#F9A8D4',
    holidayHint: 'Sắc hồng pastel dịu dàng cho ngày lễ tình nhân',
  },
];

const THEME_STORAGE_KEY = 'culinova.olipopTheme';
const COLOR_MODE_STORAGE_KEY = 'culinova.colorMode';

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface ThemeContextValue {
  theme: OlipopThemeId;
  setTheme: (id: OlipopThemeId) => void;
  currentTheme: OlipopThemeOption;
  colorMode: ColorMode;
  setColorMode: (mode: ColorMode) => void;
  resolvedColorMode: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<OlipopThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as OlipopThemeId | null;
    return OLIPOP_THEMES.some((t) => t.id === saved) ? (saved as OlipopThemeId) : 'berry';
  });

  const [colorMode, setColorModeState] = useState<ColorMode>(() => {
    const saved = localStorage.getItem(COLOR_MODE_STORAGE_KEY) as ColorMode | null;
    return saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'light';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedColorMode: 'light' | 'dark' =
    colorMode === 'system' ? (systemDark ? 'dark' : 'light') : colorMode;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-color-mode', resolvedColorMode);
    document.documentElement.classList.toggle('dark', resolvedColorMode === 'dark');
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, colorMode);
  }, [colorMode, resolvedColorMode]);

  const setTheme = useCallback((id: OlipopThemeId) => {
    setThemeState(id);
  }, []);

  const setColorMode = useCallback((mode: ColorMode) => {
    setColorModeState(mode);
  }, []);

  const currentTheme = OLIPOP_THEMES.find((t) => t.id === theme) ?? OLIPOP_THEMES[0];

  return (
    <ThemeContext.Provider
      value={{ theme, setTheme, currentTheme, colorMode, setColorMode, resolvedColorMode }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme phải được dùng trong ThemeProvider');
  return ctx;
}
