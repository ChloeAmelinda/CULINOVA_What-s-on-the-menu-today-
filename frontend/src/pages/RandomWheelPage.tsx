import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpDown,
  Ban,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CupSoda,
  HeartPulse,
  ListPlus,
  MapPin,
  PartyPopper,
  PenLine,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Star,
  Store,
  Trash2,
  Utensils,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import {
  dishApi,
  toApiError,
  type DishCardDto,
  type RandomSpinResponse,
} from '../api/client';
import {
  RandomWheelSvg,
  type RandomWheelSliceItem,
} from '../components/RandomWheelSvg';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import type { CurrencyCode, ItemType } from '../types/culinova';

type SpinMode = 'COOK' | 'EAT_OUT';
type WheelSourceMode = 'CATALOG' | 'CUSTOM';
type PanelTab = 'ITEMS' | 'RESULTS';

const CUSTOM_ENTRIES_STORAGE_KEY = 'culinova.customWheelText';
const EXTRA_CATALOG_CUSTOM_KEY = 'culinova.wheelExtraCustomDishes';
const DEFAULT_CUSTOM_TEXT = 'Phở bò tái\nBún chả Hà Nội\nCơm tấm sườn trứng\nBánh mì ốp la\nMì Ramen\nMatcha Latte\nTrà đào cam sả\nCà phê sữa đá';

const BUDGET_PRESETS_VND: Record<ItemType, readonly number[]> = {
  FOOD: [35000, 50000, 70000, 100000],
  DRINK: [25000, 35000, 50000, 70000],
};

const SLICE_DOT_COLORS: readonly string[] = [
  '#E50046',
  '#FDE68A',
  '#007B66',
  '#FFD6A5',
  '#4E0720',
  '#A6EC62',
  '#14433D',
  '#E9D5FF',
  '#15803D',
  '#FECDD3',
];

const FRIENDLY_SERVER_ERROR =
  'Không thể kết nối tới máy chủ thực đơn lúc này. Nếu máy chủ đang khởi động lại, vui lòng đợi vài giây rồi thử lại.';

function formatFriendlyApiError(err: unknown): string {
  const apiErr = toApiError(err);
  const raw = apiErr.message || '';
  if (apiErr.status === 0 || /8090|mvnw|localhost|network|kết nối/i.test(raw)) {
    return FRIENDLY_SERVER_ERROR;
  }
  return raw;
}

interface ConfettiPiece {
  id: number;
  tx: number;
  ty: number;
  rot: number;
  color: string;
  delay: number;
  size: number;
  round: boolean;
}

const CONFETTI_PIECES: readonly ConfettiPiece[] = [
  { id: 0, tx: -120, ty: -90, rot: -160, color: '#E50046', delay: 0, size: 9, round: false },
  { id: 1, tx: -88, ty: -125, rot: 140, color: '#A6EC62', delay: 20, size: 10, round: true },
  { id: 2, tx: -46, ty: -110, rot: -110, color: '#FF6B9D', delay: 40, size: 8, round: false },
  { id: 3, tx: -12, ty: -136, rot: 195, color: '#007B66', delay: 10, size: 10, round: false },
  { id: 4, tx: 28, ty: -132, rot: -145, color: '#FDE68A', delay: 30, size: 9, round: true },
  { id: 5, tx: 66, ty: -118, rot: 165, color: '#22A538', delay: 15, size: 8, round: false },
  { id: 6, tx: 106, ty: -96, rot: -180, color: '#E9D5FF', delay: 45, size: 10, round: true },
  { id: 7, tx: 132, ty: -62, rot: 130, color: '#E50046', delay: 25, size: 8, round: false },
  { id: 8, tx: -134, ty: -42, rot: 175, color: '#FFD6A5', delay: 35, size: 9, round: true },
  { id: 9, tx: -95, ty: -60, rot: -120, color: '#22A538', delay: 50, size: 7, round: false },
  { id: 10, tx: 92, ty: -54, rot: 150, color: '#A6EC62', delay: 55, size: 9, round: false },
  { id: 11, tx: 46, ty: -82, rot: -170, color: '#FF6B9D', delay: 65, size: 8, round: true },
  { id: 12, tx: -54, ty: -76, rot: 125, color: '#007B66', delay: 60, size: 8, round: false },
  { id: 13, tx: 8, ty: -98, rot: -155, color: '#FDE68A', delay: 75, size: 9, round: false },
];

const CUISINE_LABELS: Record<string, string> = {
  VIET: 'Ẩm thực Việt',
  ASIA: 'Ẩm thực Á',
  EUROPE: 'Ẩm thực Âu',
  OTHER: 'Khác',
};

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getDishPriceForMode(dish: DishCardDto, mode: SpinMode): number | null {
  if (mode === 'EAT_OUT') {
    return dish.eatOutMinPriceVnd ?? dish.estimatedCookPriceVnd;
  }
  return dish.estimatedCookPriceVnd ?? dish.eatOutMinPriceVnd;
}

function formatPresetInputValue(vnd: number, currency: CurrencyCode, rates: Record<CurrencyCode, number>): string {
  const rate = rates[currency] || 1;
  const converted = vnd / rate;
  if (currency === 'USD') return converted.toFixed(2);
  return String(Math.round(converted));
}

function formatPresetChipLabel(vnd: number, currency: CurrencyCode, formatVnd: (v: number | null | undefined) => string): string {
  if (currency === 'VND') return `${Math.round(vnd / 1000)}k ₫`;
  return formatVnd(vnd);
}

function HealthBadge({ dish, detailed = false }: { dish: DishCardDto; detailed?: boolean }) {
  if (dish.healthStatus === 'WARN') {
    const names = dish.conditionWarnings.map((w) => w.tagName).join(', ');
    return (
      <div className="rounded-2xl border border-health-warn-border bg-health-warn-bg px-3 py-2 text-xs font-bold text-health-warn">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
          <div className="space-y-1">
            <p className="font-extrabold">Cảnh báo mềm bệnh lý{names ? `: ${names}` : ''}</p>
            {detailed &&
              dish.conditionWarnings.map((w) => (
                <p key={w.tagId} className="text-[11px] leading-relaxed font-semibold text-health-warn/90">
                  • {w.warningMessage}
                  {w.matchedIngredients.length > 0 ? ` (${w.matchedIngredients.join(', ')})` : ''}
                </p>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-3 py-1 text-xs font-extrabold text-health-safe">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
      <span>An toàn với hồ sơ sức khỏe</span>
    </div>
  );
}

function pickRandomIndex(length: number): number {
  if (length <= 1) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] % length;
  }
  return Math.floor(Math.random() * length);
}

export function RandomWheelPage() {
  const { currency, rates, pppDisclaimer, formatVnd, toVnd } = useCurrency();
  const {
    allergiesCatalog,
    conditionsCatalog,
    allergyTagIds,
    conditionTagIds,
    loading: profileLoading,
  } = useHealthProfile();

  const [sourceMode, setSourceMode] = useState<WheelSourceMode>('CATALOG');
  const [itemType, setItemType] = useState<ItemType>('FOOD');
  const [mode, setMode] = useState<SpinMode>('EAT_OUT');
  const [budgetInput, setBudgetInput] = useState<string>('');
  const [reloadSeed, setReloadSeed] = useState<number>(0);

  // Danh sách toàn bộ món an toàn hiện có + danh sách đang đặt trên bánh xe
  const [allSafeDishes, setAllSafeDishes] = useState<DishCardDto[]>([]);
  const [defaultRepIds, setDefaultRepIds] = useState<number[]>([]);
  const [wheelItems, setWheelItems] = useState<DishCardDto[]>([]);
  const [dishSearch, setDishSearch] = useState('');
  const [extraDishInput, setExtraDishInput] = useState('');
  const [extraCustomDishes, setExtraCustomDishes] = useState<{ id: string; name: string }[]>(() => {
    try {
      const raw = localStorage.getItem(EXTRA_CATALOG_CUSTOM_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
    } catch {
      return [];
    }
  });
  const [loadingCandidates, setLoadingCandidates] = useState<boolean>(true);
  const [candidatesError, setCandidatesError] = useState<string>('');

  // Chế độ Thêm đồ ăn tự do (Wheel of Names)
  const [customText, setCustomText] = useState<string>(() => {
    return localStorage.getItem(CUSTOM_ENTRIES_STORAGE_KEY) || DEFAULT_CUSTOM_TEXT;
  });
  const [quickAddText, setQuickAddText] = useState('');
  const [customPanelTab, setCustomPanelTab] = useState<PanelTab>('ITEMS');
  const [customHistory, setCustomHistory] = useState<{ id: string; name: string; at: string }[]>([]);
  const [customWinner, setCustomWinner] = useState<string | null>(null);

  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [pointerBounce, setPointerBounce] = useState<boolean>(false);
  const [spinning, setSpinning] = useState<boolean>(false);
  const [spinError, setSpinError] = useState<string>('');
  const [result, setResult] = useState<RandomSpinResponse | null>(null);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [overBudgetShake, setOverBudgetShake] = useState<boolean>(false);

  const rotationRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const bounceTimeoutRef = useRef<number | null>(null);
  const confettiTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);
  const mountedRef = useRef<boolean>(true);
  const candidateReqIdRef = useRef<number>(0);
  const spinReqIdRef = useRef<number>(0);

  useEffect(() => {
    localStorage.setItem(CUSTOM_ENTRIES_STORAGE_KEY, customText);
  }, [customText]);

  useEffect(() => {
    localStorage.setItem(EXTRA_CATALOG_CUSTOM_KEY, JSON.stringify(extraCustomDishes));
  }, [extraCustomDishes]);

  const customEntries = useMemo<RandomWheelSliceItem[]>(() => {
    return customText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 36)
      .map((name, idx) => ({ id: `custom-${idx}-${name}`, name }));
  }, [customText]);

  const clearTimersAndAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (bounceTimeoutRef.current !== null) {
      window.clearTimeout(bounceTimeoutRef.current);
      bounceTimeoutRef.current = null;
    }
    if (confettiTimeoutRef.current !== null) {
      window.clearTimeout(confettiTimeoutRef.current);
      confettiTimeoutRef.current = null;
    }
    if (shakeTimeoutRef.current !== null) {
      window.clearTimeout(shakeTimeoutRef.current);
      shakeTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimersAndAnimation();
    };
  }, [clearTimersAndAnimation]);

  const triggerReload = useCallback(() => {
    setReloadSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    if (profileLoading) return;
    let cancelled = false;
    const reqId = ++candidateReqIdRef.current;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setLoadingCandidates(true);
      setCandidatesError('');
      setSpinError('');
      setResult(null);
      setShowConfetti(false);

      Promise.all([
        dishApi.randomCandidates(itemType, allergyTagIds, conditionTagIds),
        dishApi.list({ itemType, allergyTagIds, conditionTagIds }),
      ])
        .then(([candRes, listRes]) => {
          if (cancelled || !mountedRef.current || reqId !== candidateReqIdRef.current) return;
          setAllSafeDishes(listRes.dishes);
          const reps = candRes.wheelItems.length > 0 ? candRes.wheelItems : listRes.dishes.slice(0, 8);
          setWheelItems(reps);
          setDefaultRepIds(reps.map((d) => d.id));
        })
        .catch((err: unknown) => {
          if (cancelled || !mountedRef.current || reqId !== candidateReqIdRef.current) return;
          setAllSafeDishes([]);
          setWheelItems([]);
          setDefaultRepIds([]);
          setCandidatesError(formatFriendlyApiError(err));
        })
        .finally(() => {
          if (!cancelled && mountedRef.current && reqId === candidateReqIdRef.current) {
            setLoadingCandidates(false);
          }
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [itemType, allergyTagIds, conditionTagIds, profileLoading, reloadSeed]);

  const parsedBudgetVnd = useMemo<number | null>(() => {
    const trimmed = budgetInput.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) return null;
    return toVnd(num);
  }, [budgetInput, toVnd]);

  const activeAllergies = useMemo(
    () => allergiesCatalog.filter((t) => allergyTagIds.includes(t.id)),
    [allergiesCatalog, allergyTagIds],
  );
  const activeConditions = useMemo(
    () => conditionsCatalog.filter((t) => conditionTagIds.includes(t.id)),
    [conditionsCatalog, conditionTagIds],
  );

  const combinedCatalogItems = useMemo<RandomWheelSliceItem[]>(() => {
    return [...wheelItems, ...extraCustomDishes].slice(0, 36);
  }, [wheelItems, extraCustomDishes]);

  const activeSliceItems: RandomWheelSliceItem[] =
    sourceMode === 'CUSTOM' ? customEntries : combinedCatalogItems;

  const handleAddExtraDish = () => {
    const clean = extraDishInput.trim().slice(0, 60);
    if (!clean || spinning) return;
    setResult(null);
    setCustomWinner(null);
    setExtraCustomDishes((prev) => {
      if (prev.some((d) => d.name.toLowerCase() === clean.toLowerCase())) return prev;
      return [...prev, { id: `extra-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: clean }].slice(0, 20);
    });
    setExtraDishInput('');
  };

  const removeExtraDish = (idOrName: string) => {
    setExtraCustomDishes((prev) => prev.filter((d) => d.id !== idOrName && d.name !== idOrName));
    setCustomWinner(null);
  };

  const filteredCatalogDishes = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    if (!q) return allSafeDishes;
    return allSafeDishes.filter((d) => d.name.toLowerCase().includes(q));
  }, [allSafeDishes, dishSearch]);

  const selectedIdsSet = useMemo(() => new Set(wheelItems.map((d) => d.id)), [wheelItems]);

  const toggleDishOnWheel = (dish: DishCardDto) => {
    if (spinning) return;
    setResult(null);
    setWheelItems((prev) => {
      const exists = prev.some((d) => d.id === dish.id);
      if (exists) {
        return prev.filter((d) => d.id !== dish.id);
      }
      if (prev.length >= 36) return prev;
      return [...prev, dish];
    });
  };

  const selectAllDishesOnWheel = () => {
    if (spinning) return;
    setResult(null);
    setWheelItems(allSafeDishes.slice(0, 36));
  };

  const selectDefaultRepsOnWheel = () => {
    if (spinning) return;
    setResult(null);
    const repSet = new Set(defaultRepIds);
    const reps = allSafeDishes.filter((d) => repSet.has(d.id));
    setWheelItems(reps.length > 0 ? reps : allSafeDishes.slice(0, 8));
  };

  const shuffleWheelDishes = () => {
    if (spinning) return;
    setWheelItems((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = pickRandomIndex(i + 1);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  };

  const handleShuffleCustom = () => {
    if (spinning) return;
    const lines = customText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (let i = lines.length - 1; i > 0; i--) {
      const j = pickRandomIndex(i + 1);
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
    setCustomText(lines.join('\n'));
  };

  const handleSortCustom = () => {
    if (spinning) return;
    const lines = customText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'vi'));
    setCustomText(lines.join('\n'));
  };

  const handleQuickAddCustom = () => {
    const clean = quickAddText.trim();
    if (!clean) return;
    setCustomText((prev) => (prev.trim() ? `${prev.trim()}\n${clean}` : clean));
    setQuickAddText('');
  };

  const handleImportAllDishesToCustom = () => {
    if (allSafeDishes.length === 0) return;
    setCustomText(allSafeDishes.slice(0, 36).map((d) => d.name).join('\n'));
  };

  const removeCustomEntryByName = (targetName: string) => {
    const lines = customText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const idx = lines.findIndex((l) => l === targetName);
    if (idx !== -1) {
      lines.splice(idx, 1);
      setCustomText(lines.join('\n'));
    }
    setCustomWinner(null);
  };

  const runWheelAnimation = useCallback(
    (sliceCount: number, winnerIdx: number, onDone: () => void) => {
      const safeWinnerIndex = Math.max(0, Math.min(winnerIdx, sliceCount - 1));
      const sliceAngle = 360 / sliceCount;
      const targetMod = (360 - ((safeWinnerIndex * sliceAngle) % 360)) % 360;
      const startDeg = rotationRef.current;
      const currentMod = ((startDeg % 360) + 360) % 360;
      const deltaMod = (targetMod - currentMod + 360) % 360;

      const reduced = prefersReducedMotion();
      const extraFullSpins = reduced ? 0 : 6;
      const targetDeg = startDeg + extraFullSpins * 360 + deltaMod;
      const durationMs = reduced ? 300 : 3800;

      let startTime: number | null = null;
      let lastTickIndex = Math.floor((startDeg + sliceAngle / 2) / sliceAngle);

      const step = (timestamp: number) => {
        if (!mountedRef.current) return;
        if (startTime === null) startTime = timestamp;

        const elapsed = timestamp - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        const currentAngle = startDeg + (targetDeg - startDeg) * eased;

        rotationRef.current = currentAngle;
        setRotationDeg(currentAngle);

        if (!reduced) {
          const tickIndex = Math.floor((currentAngle + sliceAngle / 2) / sliceAngle);
          if (tickIndex !== lastTickIndex) {
            lastTickIndex = tickIndex;
            setPointerBounce(true);
            if (bounceTimeoutRef.current !== null) {
              window.clearTimeout(bounceTimeoutRef.current);
            }
            bounceTimeoutRef.current = window.setTimeout(() => {
              if (mountedRef.current) setPointerBounce(false);
              bounceTimeoutRef.current = null;
            }, 75);
          }
        }

        if (progress < 1) {
          rafRef.current = window.requestAnimationFrame(step);
          return;
        }

        rafRef.current = null;
        rotationRef.current = targetDeg;
        setRotationDeg(targetDeg);
        setPointerBounce(false);
        setSpinning(false);
        onDone();

        if (window.innerWidth < 1024) {
          document
            .getElementById('random-result-panel')
            ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [],
  );

  const handleSpin = useCallback(async () => {
    if (spinning) return;

    if (sourceMode === 'CUSTOM') {
      if (customEntries.length < 2) {
        setSpinError('Vui lòng nhập ít nhất 2 món ăn vào danh sách tự do để quay.');
        return;
      }
      clearTimersAndAnimation();
      setSpinError('');
      setCustomWinner(null);
      setShowConfetti(false);
      setSpinning(true);

      const winnerIndex = pickRandomIndex(customEntries.length);
      const chosen = customEntries[winnerIndex].name;
      runWheelAnimation(customEntries.length, winnerIndex, () => {
        setCustomWinner(chosen);
        setCustomHistory((prev) => [
          {
            id: `${Date.now()}-${winnerIndex}`,
            name: chosen,
            at: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          },
          ...prev,
        ]);
        if (!prefersReducedMotion()) {
          setShowConfetti(true);
          confettiTimeoutRef.current = window.setTimeout(() => {
            if (mountedRef.current) setShowConfetti(false);
            confettiTimeoutRef.current = null;
          }, 900);
        }
      });
      return;
    }

    if (loadingCandidates || combinedCatalogItems.length < 2) return;

    const reqId = ++spinReqIdRef.current;
    clearTimersAndAnimation();
    setSpinError('');
    setResult(null);
    setCustomWinner(null);
    setShowConfetti(false);
    setOverBudgetShake(false);
    setPointerBounce(false);
    setSpinning(true);

    // Nếu không có món ngoài CSDL và đúng tập đại diện <= 8 món từ Backend, gọi API /dishes/random;
    // Nếu có trộn thêm món ngoài CSDL hoặc tự chọn từ toàn bộ thực đơn, tính công bằng trên đúng danh sách trên bánh xe.
    const defaultSet = new Set(defaultRepIds);
    const usesBackendRepsOnly =
      extraCustomDishes.length === 0 &&
      wheelItems.length <= 8 &&
      wheelItems.length >= 2 &&
      wheelItems.every((d) => defaultSet.has(d.id));

    try {
      if (!usesBackendRepsOnly) {
        const winnerIndex = pickRandomIndex(combinedCatalogItems.length);
        const pickedSlice = combinedCatalogItems[winnerIndex];
        const isDbDish = winnerIndex < wheelItems.length;

        if (!isDbDish) {
          runWheelAnimation(combinedCatalogItems.length, winnerIndex, () => {
            setCustomWinner(pickedSlice.name);
            if (!prefersReducedMotion()) {
              setShowConfetti(true);
              confettiTimeoutRef.current = window.setTimeout(() => {
                if (mountedRef.current) setShowConfetti(false);
                confettiTimeoutRef.current = null;
              }, 900);
            }
          });
          return;
        }
      }

      let spinRes: RandomSpinResponse;
      if (usesBackendRepsOnly) {
        spinRes = await dishApi.spinRandom({
          itemType,
          mode,
          budgetVnd: parsedBudgetVnd,
          allergyTagIds,
          conditionTagIds,
          wheelDishIds: wheelItems.map((item) => item.id),
        });
      } else {
        const dbPool = wheelItems.slice(0, Math.min(wheelItems.length, combinedCatalogItems.length));
        const winnerIndex = pickRandomIndex(dbPool.length);
        const winner = dbPool[winnerIndex];
        const actualPrice = getDishPriceForMode(winner, mode) ?? 0;
        const hasBudget = parsedBudgetVnd !== null && parsedBudgetVnd > 0;
        const overBudget = hasBudget && actualPrice > (parsedBudgetVnd ?? 0);
        const overAmount = overBudget ? actualPrice - (parsedBudgetVnd ?? 0) : 0;
        const cookPrice = winner.estimatedCookPriceVnd ?? actualPrice;
        const pivotAvailable = overBudget && mode === 'EAT_OUT' && cookPrice < actualPrice;
        const savings = pivotAvailable ? actualPrice - cookPrice : 0;
        const fitsCook = pivotAvailable && cookPrice <= (parsedBudgetVnd ?? 0);
        const actionLabel = itemType === 'DRINK' ? 'Tự pha món này' : 'Tự nấu món này';
        const alternatives = overBudget
          ? allSafeDishes
              .filter(
                (d) =>
                  d.id !== winner.id &&
                  (getDishPriceForMode(d, mode) ?? 0) <= (parsedBudgetVnd ?? 0),
              )
              .slice(0, 3)
          : [];

        spinRes = {
          itemType,
          mode,
          wheelItems,
          winnerIndex,
          winner,
          budgetVnd: parsedBudgetVnd,
          actualPriceVnd: actualPrice,
          overBudget,
          overAmountVnd: overAmount,
          pivotToCook: pivotAvailable
            ? {
                available: true,
                cookPriceVnd: cookPrice,
                savingsVnd: savings,
                fitsBudget: fitsCook,
                message: fitsCook
                  ? `${actionLabel} chỉ tốn khoảng ${cookPrice.toLocaleString('vi-VN')}đ — vừa khít ngân sách!`
                  : `${actionLabel} rẻ hơn đi quán khoảng ${savings.toLocaleString('vi-VN')}đ.`,
              }
            : null,
          alternatives,
        };
      }

      if (!mountedRef.current || reqId !== spinReqIdRef.current) return;
      const syncedItems = spinRes.wheelItems.length > 0 ? spinRes.wheelItems : wheelItems;
      if (usesBackendRepsOnly) setWheelItems(syncedItems);

      const displayList = usesBackendRepsOnly ? syncedItems : combinedCatalogItems;
      if (displayList.length === 0) {
        setSpinning(false);
        setSpinError('Không còn món nào phù hợp trên vòng quay.');
        return;
      }

      runWheelAnimation(displayList.length, spinRes.winnerIndex, () => {
        setResult(spinRes);
        if (!prefersReducedMotion()) {
          if (!spinRes.overBudget) {
            setShowConfetti(true);
            confettiTimeoutRef.current = window.setTimeout(() => {
              if (mountedRef.current) setShowConfetti(false);
              confettiTimeoutRef.current = null;
            }, 900);
          } else {
            setOverBudgetShake(true);
            shakeTimeoutRef.current = window.setTimeout(() => {
              if (mountedRef.current) setOverBudgetShake(false);
              shakeTimeoutRef.current = null;
            }, 460);
          }
        }
      });
    } catch (err) {
      if (!mountedRef.current || reqId !== spinReqIdRef.current) return;
      setSpinning(false);
      setSpinError(formatFriendlyApiError(err));
    }
  }, [
    allSafeDishes,
    allergyTagIds,
    clearTimersAndAnimation,
    combinedCatalogItems,
    conditionTagIds,
    customEntries,
    defaultRepIds,
    extraCustomDishes.length,
    itemType,
    loadingCandidates,
    mode,
    parsedBudgetVnd,
    runWheelAnimation,
    sourceMode,
    spinning,
    wheelItems,
  ]);

  const canSpin =
    sourceMode === 'CUSTOM'
      ? !spinning && customEntries.length >= 2
      : !spinning && !loadingCandidates && combinedCatalogItems.length >= 2;
  const presets = BUDGET_PRESETS_VND[itemType];

  const pillClass = (active: boolean) =>
    `inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-extrabold transition-[background-color,color,border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
      active
        ? 'bg-forest text-white shadow-xs'
        : 'border border-sand-border bg-cream text-forest hover:border-forest/40 hover:bg-pop-mint'
    } ${spinning ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`;

  return (
    <section className="space-y-6">
      <style>{`
        @keyframes culinova-confetti-burst {
          0% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(0.75); }
          70% { opacity: 1; }
          100% { opacity: 0; transform: translate3d(var(--tx), var(--ty), 0) rotate(var(--rot)) scale(1.05); }
        }
        @keyframes culinova-soft-shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          20% { transform: translate3d(-6px, 0, 0); }
          45% { transform: translate3d(5px, 0, 0); }
          70% { transform: translate3d(-3px, 0, 0); }
          88% { transform: translate3d(2px, 0, 0); }
        }
        .culinova-confetti-piece { animation: culinova-confetti-burst 850ms cubic-bezier(0.16, 1, 0.3, 1) forwards; will-change: transform, opacity; }
        .culinova-overbudget-shake { animation: culinova-soft-shake 420ms ease-out both; will-change: transform; }
        @media (prefers-reduced-motion: reduce) {
          .culinova-confetti-piece, .culinova-overbudget-shake { animation: none !important; }
        }
      `}</style>

      {/* Header + 2 chế độ nguồn quay */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
            Vòng quay Random Thông minh
          </span>
          <h1 className="font-display text-3xl font-black tracking-tight text-forest md:text-4xl">
            Hôm nay ăn gì, uống gì?
          </h1>
          <p className="max-w-2xl text-sm text-sage">
            Chọn từ <strong className="text-forest">tất cả món hiện có</strong> (lọc dị ứng + cân đối ngân sách) hoặc chuyển sang{' '}
            <strong className="text-forest">Thêm đồ ăn tự do</strong> để tự gõ danh sách bạn thích.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-sand-border bg-white p-1 shadow-2xs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'CATALOG'}
              disabled={spinning}
              onClick={() => {
                setSourceMode('CATALOG');
                setCustomWinner(null);
                setSpinError('');
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition disabled:cursor-not-allowed ${
                sourceMode === 'CATALOG' ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-cream'
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Món Culinova ({allSafeDishes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'CUSTOM'}
              disabled={spinning}
              onClick={() => {
                setSourceMode('CUSTOM');
                setResult(null);
                setSpinError('');
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition disabled:cursor-not-allowed ${
                sourceMode === 'CUSTOM' ? 'bg-forest text-white shadow-2xs' : 'text-forest hover:bg-cream'
              }`}
            >
              <PenLine className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              Thêm đồ ăn tự do ({customEntries.length})
            </button>
          </div>

          <Link
            to="/health-profile"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-sand-border bg-white px-4 text-xs font-extrabold text-forest transition hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <HeartPulse className="h-4 w-4 text-crimson" strokeWidth={2.2} />
            Hồ sơ ({allergyTagIds.length + conditionTagIds.length})
          </Link>
        </div>
      </div>

      {/* Thanh điều khiển Ngân sách & Phân loại (chỉ hiện ở chế độ Món Culinova) */}
      {sourceMode === 'CATALOG' && (
        <div className="surface-card space-y-4 p-5 md:p-6">
          <div className="grid gap-4 lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:items-end">
            <div>
              <p className="text-[11px] font-extrabold tracking-wide text-sage uppercase">Loại thực đơn</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={itemType === 'FOOD'}
                  disabled={spinning}
                  onClick={() => !spinning && setItemType('FOOD')}
                  className={pillClass(itemType === 'FOOD')}
                >
                  <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  Món ăn
                </button>
                <button
                  type="button"
                  aria-pressed={itemType === 'DRINK'}
                  disabled={spinning}
                  onClick={() => !spinning && setItemType('DRINK')}
                  className={pillClass(itemType === 'DRINK')}
                >
                  <CupSoda className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  Đồ uống
                </button>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-extrabold tracking-wide text-sage uppercase">Hình thức thưởng thức</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={mode === 'COOK'}
                  disabled={spinning}
                  onClick={() => {
                    if (!spinning) {
                      setMode('COOK');
                      setResult(null);
                    }
                  }}
                  className={pillClass(mode === 'COOK')}
                >
                  <ChefHat className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  Tự làm
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'EAT_OUT'}
                  disabled={spinning}
                  onClick={() => {
                    if (!spinning) {
                      setMode('EAT_OUT');
                      setResult(null);
                    }
                  }}
                  className={pillClass(mode === 'EAT_OUT')}
                >
                  <Store className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  Ăn/Uống ngoài
                </button>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="random-wheel-budget"
                  className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-sage uppercase"
                >
                  <Wallet className="h-3.5 w-3.5 text-forest" strokeWidth={2.2} />
                  Ngân sách mong muốn ({currency})
                </label>
                {parsedBudgetVnd !== null && currency !== 'VND' && (
                  <span className="text-[11px] font-bold text-sage tabular-nums">
                    ≈ {new Intl.NumberFormat('vi-VN').format(parsedBudgetVnd)} ₫
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[190px] flex-1">
                  <input
                    id="random-wheel-budget"
                    type="number"
                    min={0}
                    step={currency === 'USD' ? '0.5' : '1000'}
                    disabled={spinning}
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    placeholder={currency === 'VND' ? 'VD: 50000 (để trống = thoải mái)' : `Nhập mức chi (${currency})`}
                    className="w-full rounded-full border border-sand-border bg-cream py-2.5 pr-9 pl-4 text-sm font-extrabold text-forest outline-none transition focus:border-forest focus:bg-white"
                  />
                  {budgetInput && !spinning && (
                    <button
                      type="button"
                      onClick={() => setBudgetInput('')}
                      aria-label="Xóa ngân sách"
                      className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sage hover:text-forest"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {presets.map((presetVnd) => {
                    const presetStr = formatPresetInputValue(presetVnd, currency, rates);
                    const active = budgetInput === presetStr;
                    return (
                      <button
                        key={presetVnd}
                        type="button"
                        aria-pressed={active}
                        disabled={spinning}
                        onClick={() => setBudgetInput(presetStr)}
                        className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-extrabold tabular-nums transition disabled:cursor-not-allowed disabled:opacity-60 ${
                          active
                            ? 'border-2 border-forest bg-lime-pop text-forest shadow-2xs'
                            : 'border border-sand-border bg-white text-forest hover:border-forest/40 hover:bg-pop-butter'
                        }`}
                      >
                        {formatPresetChipLabel(presetVnd, currency, formatVnd)}
                      </button>
                    );
                  })}
                </div>
              </div>
              {currency !== 'VND' && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-health-warn">
                  <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  {pppDisclaimer}.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-sand-border pt-3 text-xs">
            {activeAllergies.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-health-danger-border bg-health-danger-bg px-2.5 py-1 font-extrabold text-health-danger"
              >
                <Ban className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                Đã lọc dị ứng: {tag.name}
              </span>
            ))}
            {activeConditions.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-health-warn-border bg-health-warn-bg px-2.5 py-1 font-extrabold text-health-warn"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                Cảnh báo bệnh lý: {tag.name}
              </span>
            ))}
            {activeAllergies.length === 0 && activeConditions.length === 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-3 py-1 font-bold text-health-safe">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                An toàn tuyệt đối cho mọi khẩu vị
              </span>
            )}
          </div>
        </div>
      )}

      {(candidatesError || spinError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-health-danger-border bg-health-danger-bg px-5 py-4 text-sm font-bold text-health-danger"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.2} />
            <span>{candidatesError || spinError}</span>
          </div>
          {candidatesError ? (
            <button
              type="button"
              onClick={triggerReload}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-health-danger px-4 text-xs font-extrabold text-white transition hover:opacity-90"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.2} />
              Thử tải lại
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSpinError('')}
              aria-label="Đóng thông báo lỗi"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-health-danger transition hover:bg-health-danger/10"
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          )}
        </div>
      )}

      {/* Bố cục chính 2 cột: Trái Bánh xe • Phải Danh sách món / Tự do / Kết quả */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
        {/* CỘT TRÁI: Vòng quay SVG */}
        <div className="surface-card relative overflow-hidden p-6 md:p-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand-border bg-cream px-3.5 py-1 text-xs font-extrabold text-forest">
              <Utensils className="h-3.5 w-3.5 text-crimson" strokeWidth={2.2} />
              {sourceMode === 'CUSTOM'
                ? `${customEntries.length} món tự do trên bánh xe`
                : loadingCandidates
                  ? 'Đang chuẩn bị bánh xe…'
                  : `${combinedCatalogItems.length} món trên bánh xe${extraCustomDishes.length > 0 ? ` (+${extraCustomDishes.length} ngoài CSDL)` : ''} / tổng ${allSafeDishes.length} món`}
            </span>

            {sourceMode === 'CATALOG' && wheelItems.length > 1 && (
              <button
                type="button"
                disabled={spinning}
                onClick={shuffleWheelDishes}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sand-border bg-white px-3 py-1 text-xs font-extrabold text-forest transition hover:border-forest disabled:cursor-not-allowed disabled:opacity-55"
              >
                <Shuffle className="h-3.5 w-3.5" strokeWidth={2.2} />
                Xáo trộn
              </button>
            )}
          </div>

          {sourceMode === 'CATALOG' && loadingCandidates ? (
            <div className="flex flex-col items-center justify-center py-4" aria-busy="true" aria-label="Đang tải vòng quay">
              <div className="relative flex w-full max-w-[400px] items-center justify-center aspect-[400/420]">
                <div className="skeleton-shimmer h-[88%] w-[88%] rounded-full border-8 border-sand-border" />
              </div>
              <div className="skeleton-shimmer mt-6 h-14 w-full max-w-xs rounded-full" />
              <div className="skeleton-shimmer mt-2.5 h-3.5 w-52 rounded-full" />
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="relative flex w-full max-w-[420px] items-center justify-center">
                <RandomWheelSvg
                  items={activeSliceItems}
                  rotationDeg={rotationDeg}
                  pointerBounce={pointerBounce}
                  spinning={spinning}
                  onSpinClick={() => void handleSpin()}
                  disabled={!canSpin}
                />
              </div>

              <div className="mt-6 flex w-full flex-col items-center gap-2.5">
                <button
                  type="button"
                  disabled={!canSpin}
                  onClick={() => void handleSpin()}
                  className="inline-flex w-full max-w-xs cursor-pointer items-center justify-center gap-2.5 rounded-full bg-crimson px-7 py-4 text-base font-black tracking-wide text-white shadow-[0_10px_24px_-6px_rgba(229,0,70,0.44)] transition-[transform,background-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-crimson-deep hover:shadow-[0_14px_28px_-6px_rgba(229,0,70,0.54)] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none disabled:hover:translate-y-0 motion-reduce:transform-none"
                >
                  <RotateCw className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} strokeWidth={2.4} />
                  {spinning ? 'ĐANG QUAY...' : 'QUAY NGẪU NHIÊN!'}
                </button>
                <p className="text-center text-xs font-semibold text-sage">
                  {activeSliceItems.length < 2
                    ? 'Hãy chọn hoặc nhập ít nhất 2 món để bắt đầu quay.'
                    : sourceMode === 'CUSTOM'
                      ? 'Chế độ tự do — mỗi lần quay chọn ngẫu nhiên công bằng tuyệt đối.'
                      : parsedBudgetVnd !== null
                        ? `Ngân sách: ${formatVnd(parsedBudgetVnd)} (${mode === 'COOK' ? 'Tự làm' : 'Ăn ngoài'})`
                        : 'Đang quay theo danh sách món bạn chọn'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* CỘT PHẢI: Trạng thái quay / Kết quả / Danh sách tự do (ảnh 5) / Tất cả món hiện có */}
        <div id="random-result-panel" aria-live="polite" className="relative overflow-x-clip">
          {showConfetti && (
            <div aria-hidden="true" className="pointer-events-none absolute top-24 left-1/2 z-20 -translate-x-1/2">
              {CONFETTI_PIECES.map((piece) => (
                <span
                  key={piece.id}
                  className={`culinova-confetti-piece absolute block ${piece.round ? 'rounded-full' : 'rounded-xs'}`}
                  style={
                    {
                      width: `${piece.size}px`,
                      height: `${piece.round ? piece.size : Math.round(piece.size * 0.6)}px`,
                      backgroundColor: piece.color,
                      animationDelay: `${piece.delay}ms`,
                      '--tx': `${piece.tx}px`,
                      '--ty': `${piece.ty}px`,
                      '--rot': `${piece.rot}deg`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {spinning ? (
            <div className="surface-card border-2 border-forest bg-cream p-6 md:p-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.2} />
                Bánh xe đang xoay…
              </span>
              <h2 className="heading-ui mt-3 text-2xl text-forest">
                Đang chốt món chân ái cho bạn!
              </h2>
              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {activeSliceItems.slice(0, 8).map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="flex items-center gap-2 rounded-2xl border border-sand-border bg-white/85 px-3 py-2 text-xs font-bold text-forest"
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-forest/20"
                      style={{ backgroundColor: SLICE_DOT_COLORS[idx % SLICE_DOT_COLORS.length] }}
                    />
                    <span className="truncate">{item.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : customWinner ? (
            /* KẾT QUẢ QUAY MÓN TỰ DO / MÓN NGOÀI CSDL */
            <div className="surface-card space-y-5 border-2 border-health-safe-border p-6 md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-3.5 py-1 text-xs font-black text-health-safe">
                  <PartyPopper className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  {sourceMode === 'CUSTOM' ? 'KẾT QUẢ VÒNG QUAY TỰ DO' : 'TRÚNG MÓN TỰ THÊM (NGOÀI CSDL)'}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomWinner(null)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-sage transition hover:text-forest"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                  Quay lại danh sách
                </button>
              </div>
              <h2 className="heading-ui text-3xl text-forest md:text-4xl">
                {customWinner}
              </h2>
              <p className="text-sm text-sage">
                Món này vừa được bánh xe chọn ngẫu nhiên! Bạn có thể quay tiếp, gỡ khỏi vòng quay hoặc tìm món tương tự trong thực đơn.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleSpin()}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-extrabold text-white transition hover:bg-forest-deep"
                >
                  <RotateCw className="h-4 w-4" strokeWidth={2.2} />
                  Quay lại lần nữa
                </button>
                <button
                  type="button"
                  onClick={() =>
                    sourceMode === 'CUSTOM'
                      ? removeCustomEntryByName(customWinner)
                      : removeExtraDish(customWinner)
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-health-danger-border bg-health-danger-bg px-4 py-3 text-xs font-extrabold text-health-danger transition hover:opacity-90"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.2} />
                  Xóa khỏi vòng quay
                </button>
              </div>
            </div>
          ) : sourceMode === 'CUSTOM' ? (
            /* BẢNG NHẬP ĐỒ ĂN TỰ DO KIỂU WHEEL OF NAMES */
            <div className="surface-card space-y-4 p-5 md:p-6">
              <div className="flex items-center justify-between border-b border-sand-border pb-3">
                <div className="flex gap-2" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={customPanelTab === 'ITEMS'}
                    onClick={() => setCustomPanelTab('ITEMS')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                      customPanelTab === 'ITEMS'
                        ? 'bg-forest text-white'
                        : 'border border-sand-border bg-cream text-forest hover:border-forest/40'
                    }`}
                  >
                    Mục
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                        customPanelTab === 'ITEMS'
                          ? 'bg-white/20 text-white'
                          : 'border border-sand-border bg-white text-forest'
                      }`}
                    >
                      {customEntries.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={customPanelTab === 'RESULTS'}
                    onClick={() => setCustomPanelTab('RESULTS')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                      customPanelTab === 'RESULTS'
                        ? 'bg-forest text-white'
                        : 'border border-sand-border bg-cream text-forest hover:border-forest/40'
                    }`}
                  >
                    Kết quả
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                        customPanelTab === 'RESULTS'
                          ? 'bg-white/20 text-white'
                          : 'border border-sand-border bg-white text-forest'
                      }`}
                    >
                      {customHistory.length}
                    </span>
                  </button>
                </div>
                <span className="text-[11px] font-bold text-sage">Tối đa 36 mục</span>
              </div>

              {customPanelTab === 'ITEMS' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleShuffleCustom}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sand-border bg-cream px-3 py-1.5 text-xs font-extrabold text-forest transition hover:border-forest"
                    >
                      <Shuffle className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Xáo trộn
                    </button>
                    <button
                      type="button"
                      onClick={handleSortCustom}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sand-border bg-cream px-3 py-1.5 text-xs font-extrabold text-forest transition hover:border-forest"
                    >
                      <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Sắp xếp A–Z
                    </button>
                    <button
                      type="button"
                      onClick={handleImportAllDishesToCustom}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sand-border bg-cream px-3 py-1.5 text-xs font-extrabold text-forest transition hover:border-forest"
                    >
                      <ListPlus className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Lấy món có sẵn
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomText('')}
                      className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-health-danger transition hover:bg-health-danger-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Xóa hết
                    </button>
                  </div>

                  {/* Thêm nhanh 1 món */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={quickAddText}
                      onChange={(e) => setQuickAddText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickAddCustom();
                        }
                      }}
                      placeholder="Nhập nhanh tên món rồi bấm Thêm…"
                      className="flex-1 rounded-full border border-sand-border bg-cream px-4 py-2 text-sm font-semibold text-forest outline-none focus:border-forest"
                    />
                    <button
                      type="button"
                      onClick={handleQuickAddCustom}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-forest px-4 py-2 text-xs font-extrabold text-white transition hover:bg-forest-deep"
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.2} />
                      Thêm
                    </button>
                  </div>

                  <div>
                    <label htmlFor="custom-wheel-textarea" className="mb-1 block text-xs font-bold text-sage">
                      Hoặc chỉnh sửa trực tiếp danh sách (mỗi dòng 1 món):
                    </label>
                    <textarea
                      id="custom-wheel-textarea"
                      rows={10}
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder={'Phở bò tái\nBún đậu mắm tôm\nTrà sữa'}
                      className="w-full rounded-2xl border border-sand-border bg-cream p-4 font-sans text-sm leading-relaxed font-semibold text-forest outline-none focus:border-forest"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {customHistory.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-sand-border bg-cream p-6 text-center text-xs font-semibold text-sage">
                      Chưa có kết quả nào. Hãy quay bánh xe để lưu lại lịch sử các món đã chọn!
                    </p>
                  ) : (
                    <>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setCustomHistory([])}
                          className="cursor-pointer text-xs font-extrabold text-health-danger hover:underline"
                        >
                          Xóa lịch sử
                        </button>
                      </div>
                      <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {customHistory.map((h, i) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between rounded-2xl border border-sand-border bg-cream px-3.5 py-2.5 text-sm"
                          >
                            <span className="font-extrabold text-forest">
                              #{customHistory.length - i}. {h.name}
                            </span>
                            <span className="text-xs font-bold text-sage tabular-nums">{h.at}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : result ? (
            result.overBudget ? (
              <div
                className={`surface-card space-y-5 border-2 border-health-warn-border bg-health-warn-bg p-6 md:p-7 ${overBudgetShake ? 'culinova-overbudget-shake' : ''}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-health-warn px-3.5 py-1 text-xs font-black text-white">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                    VƯỢT MỨC CHI TRẢ
                  </span>
                  <span className="rounded-full border border-health-warn-border bg-white px-3 py-1 text-xs font-extrabold text-health-warn tabular-nums">
                    Vượt ngân sách {formatVnd(result.overAmountVnd)}
                  </span>
                </div>

                <div className="rounded-2xl border border-health-warn-border bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-extrabold tracking-wide text-sage uppercase">
                      Món vừa chọn ({result.mode === 'EAT_OUT' ? 'Ăn ngoài' : 'Tự làm'})
                    </p>
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-sage transition hover:text-forest"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                      Chọn lại món
                    </button>
                  </div>
                  <h2 className="heading-ui mt-1.5 text-2xl text-forest md:text-3xl">{result.winner.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-sage">
                    <span>{CUISINE_LABELS[result.winner.cuisineType] ?? result.winner.cuisineType}</span>
                    {result.winner.prepTimeMins != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {result.winner.prepTimeMins} phút
                      </span>
                    )}
                    <span>bởi {result.winner.authorName}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-sand-border pt-3">
                    <div>
                      <p className="text-[11px] font-bold text-sage">Chi phí ước tính</p>
                      <p className="text-xl font-black text-health-warn tabular-nums">
                        {formatVnd(result.actualPriceVnd)}
                      </p>
                    </div>
                    {result.budgetVnd != null && (
                      <div className="text-right">
                        <p className="text-[11px] font-bold text-sage">Ngân sách</p>
                        <p className="text-sm font-extrabold text-forest tabular-nums">
                          {formatVnd(result.budgetVnd)}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="mt-3">
                    <HealthBadge dish={result.winner} detailed />
                  </div>
                </div>

                {result.pivotToCook?.available && (
                  <div className="rounded-2xl border-2 border-forest bg-lime-pop/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-black text-lime-pop">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                        Gợi ý Bẻ lái thông minh
                      </span>
                      {result.pivotToCook.fitsBudget && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-health-safe-border bg-health-safe-bg px-2.5 py-0.5 text-[11px] font-extrabold text-health-safe">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                          Vừa túi tiền khi tự làm!
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed font-semibold text-forest">
                      {result.pivotToCook.message}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-sand-border bg-white/95 p-3">
                      <div>
                        <p className="text-[11px] font-bold text-sage">Giá tự nấu / tự pha</p>
                        <p className="text-lg font-black text-forest tabular-nums">
                          {formatVnd(result.pivotToCook.cookPriceVnd)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-sage">Tiết kiệm ngay</p>
                        <p className="text-lg font-black text-health-safe tabular-nums">
                          {formatVnd(result.pivotToCook.savingsVnd)}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/dishes/${result.winner.id}`}
                      className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-extrabold text-white transition hover:bg-forest-deep"
                    >
                      Xem công thức tự làm
                      <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                    </Link>
                  </div>
                )}

                {result.alternatives.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="heading-ui inline-flex items-center gap-1.5 text-xs tracking-wide text-forest uppercase">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-badge-teal" strokeWidth={2.2} />
                      {result.alternatives.length} lựa chọn thay thế vừa túi tiền
                    </h3>
                    <div className="space-y-2">
                      {result.alternatives.map((alt) => (
                        <Link
                          key={alt.id}
                          to={`/dishes/${alt.id}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-sand-border bg-white p-3.5 transition hover:border-forest"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="heading-ui truncate text-base text-forest">{alt.name}</p>
                            <HealthBadge dish={alt} />
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-black text-forest tabular-nums">
                              {formatVnd(getDishPriceForMode(alt, result.mode))}
                            </p>
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-badge-teal">
                              Xem ngay <ArrowRight className="h-3 w-3" strokeWidth={2.2} />
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleSpin()}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-forest bg-white px-4 py-2.5 text-sm font-extrabold text-forest transition hover:bg-cream"
                  >
                    <RotateCw className="h-4 w-4" strokeWidth={2.2} />
                    Quay lại lần nữa
                  </button>
                  {result.mode === 'EAT_OUT' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(result.winner.name + ' gần đây')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-health-warn-border bg-white px-4 py-2.5 text-xs font-extrabold text-forest transition hover:border-forest"
                    >
                      <MapPin className="h-4 w-4 text-crimson" strokeWidth={2.2} />
                      Tìm trên Maps
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="surface-card space-y-5 border-2 border-health-safe-border p-6 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-health-safe-border bg-health-safe-bg px-3.5 py-1 text-xs font-black text-health-safe">
                    <PartyPopper className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                    KHỚP NGÂN SÁCH!
                  </span>
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-extrabold text-sage transition hover:text-forest"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Chọn lại món
                  </button>
                </div>
                <div>
                  <h2 className="heading-ui text-3xl leading-tight text-forest">{result.winner.name}</h2>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-sage">
                    <span>{CUISINE_LABELS[result.winner.cuisineType] ?? result.winner.cuisineType}</span>
                    {result.winner.prepTimeMins != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                        {result.winner.prepTimeMins} phút
                      </span>
                    )}
                    <span>bởi {result.winner.authorName}</span>
                  </div>
                </div>
                <HealthBadge dish={result.winner} detailed />
                <div className="rounded-2xl border border-sand-border bg-cream p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-sage">
                        Chi phí dự kiến ({result.mode === 'EAT_OUT' ? 'Ăn / Uống ngoài' : 'Tự nấu / Tự pha'})
                      </p>
                      <p className="mt-0.5 text-2xl font-black text-forest tabular-nums">
                        {formatVnd(result.actualPriceVnd)}
                      </p>
                    </div>
                    {result.budgetVnd != null && (
                      <span className="rounded-full border border-health-safe-border bg-health-safe-bg px-3 py-1 text-xs font-extrabold text-health-safe tabular-nums">
                        Trong mức {formatVnd(result.budgetVnd)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="space-y-2.5">
                  <Link
                    to={`/dishes/${result.winner.id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-forest-deep"
                  >
                    Xem công thức &amp; Shopping List
                    <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                  </Link>
                  {result.mode === 'EAT_OUT' && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(result.winner.name + ' gần đây')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-forest bg-lime-pop px-6 py-3 text-sm font-extrabold text-forest transition hover:bg-lime-deep"
                    >
                      <MapPin className="h-4 w-4" strokeWidth={2.2} />
                      Mở Google Maps tìm quán gần nhất
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSpin()}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-sand-border bg-cream px-5 py-2.5 text-sm font-extrabold text-forest transition hover:border-forest"
                  >
                    <RotateCw className="h-4 w-4" strokeWidth={2.2} />
                    Quay thêm món khác
                  </button>
                </div>
              </div>
            )
          ) : (
            /* TRƯỚC KHI QUAY: Hiển thị TẤT CẢ món ăn hiện có để người dùng tự do chọn lên bánh xe */
            <div className="surface-card space-y-4 p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="heading-ui text-xl text-forest">
                    Tất cả món hiện có ({allSafeDishes.length})
                  </h2>
                  <p className="text-xs text-sage">
                    Tick chọn món hoặc thêm nhanh món bất kỳ ngoài dữ liệu ({combinedCatalogItems.length} món trên bánh xe).
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-health-safe-border bg-health-safe-bg px-2.5 py-1 text-[11px] font-extrabold text-health-safe">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  Sạch dị ứng 100%
                </span>
              </div>

              {/* Ô thêm nhanh 1 món bất kỳ không có trong CSDL vào cùng bánh xe */}
              <div className="space-y-2 rounded-2xl border border-dashed border-forest/35 bg-cream p-3">
                <label
                  htmlFor="wheel-extra-custom-input"
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-forest uppercase"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.4} />
                  Thêm 1 món bất kỳ (chưa có trong dữ liệu)
                </label>
                <div className="flex gap-2">
                  <input
                    id="wheel-extra-custom-input"
                    type="text"
                    maxLength={60}
                    value={extraDishInput}
                    onChange={(e) => setExtraDishInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddExtraDish();
                      }
                    }}
                    placeholder="VD: Bánh tráng nướng đầu ngõ, Trà chanh giã tay…"
                    className="flex-1 rounded-full border border-sand-border bg-white px-3.5 py-1.5 text-xs font-semibold text-forest outline-none focus:border-forest"
                  />
                  <button
                    type="button"
                    disabled={!extraDishInput.trim() || spinning}
                    onClick={handleAddExtraDish}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-lime-pop px-3.5 py-1.5 text-xs font-extrabold text-[#14433D] transition hover:bg-lime-deep disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Thêm
                  </button>
                </div>
                {extraCustomDishes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {extraCustomDishes.map((extra) => (
                      <span
                        key={extra.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-forest/25 bg-white px-2.5 py-1 text-[11px] font-extrabold text-forest"
                      >
                        <span className="rounded-full bg-pop-purple px-1.5 py-0.2 text-[9px] font-black text-forest">
                          Ngoài CSDL
                        </span>
                        <span>{extra.name}</span>
                        <button
                          type="button"
                          onClick={() => removeExtraDish(extra.id)}
                          aria-label={`Gỡ ${extra.name}`}
                          className="ml-0.5 cursor-pointer rounded-full p-0.5 text-sage transition hover:text-health-danger"
                        >
                          <X className="h-3 w-3" strokeWidth={2.2} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-sage"
                  strokeWidth={2.2}
                />
                <input
                  type="text"
                  value={dishSearch}
                  onChange={(e) => setDishSearch(e.target.value)}
                  placeholder="Tìm món ăn / đồ uống muốn đưa vào vòng quay…"
                  className="w-full rounded-full border border-sand-border bg-cream py-2 pr-9 pl-9 text-xs font-semibold text-forest outline-none focus:border-forest"
                />
                {dishSearch && (
                  <button
                    type="button"
                    onClick={() => setDishSearch('')}
                    aria-label="Xóa từ khóa lọc món"
                    className="absolute top-1/2 right-2.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sage hover:text-forest"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={selectAllDishesOnWheel}
                  className="cursor-pointer rounded-full border border-sand-border bg-cream px-3 py-1 text-[11px] font-extrabold text-forest transition hover:border-forest"
                >
                  Chọn tất cả ({Math.min(allSafeDishes.length, 36)})
                </button>
                <button
                  type="button"
                  onClick={selectDefaultRepsOnWheel}
                  className="cursor-pointer rounded-full border border-sand-border bg-cream px-3 py-1 text-[11px] font-extrabold text-forest transition hover:border-forest"
                >
                  8 món đại diện
                </button>
                <button
                  type="button"
                  onClick={() => setWheelItems([])}
                  className="cursor-pointer rounded-full border border-health-danger-border bg-health-danger-bg px-3 py-1 text-[11px] font-extrabold text-health-danger transition hover:opacity-90"
                >
                  Bỏ chọn hết
                </button>
              </div>

              <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                {loadingCandidates ? (
                  Array.from({ length: 6 }, (_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-sand-border bg-cream/60 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="skeleton-shimmer h-5 w-5 rounded-md" />
                        <div className="skeleton-shimmer h-8 w-8 rounded-lg" />
                        <div className="space-y-1.5">
                          <div className="skeleton-shimmer h-3.5 w-32 rounded-full" />
                          <div className="skeleton-shimmer h-2.5 w-20 rounded-full" />
                        </div>
                      </div>
                      <div className="skeleton-shimmer h-5 w-16 rounded-full" />
                    </div>
                  ))
                ) : filteredCatalogDishes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-sand-border bg-cream/60 p-6 text-center text-xs text-sage">
                    <p className="font-semibold">
                      {dishSearch
                        ? `Không tìm thấy món nào khớp với “${dishSearch}”.`
                        : 'Chưa có món ăn nào khả dụng trong phân loại này.'}
                    </p>
                    {dishSearch && (
                      <button
                        type="button"
                        onClick={() => setDishSearch('')}
                        className="mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-forest px-3.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-forest-deep"
                      >
                        Xóa từ khóa tìm kiếm
                      </button>
                    )}
                  </div>
                ) : (
                  filteredCatalogDishes.map((dish) => {
                    const selected = selectedIdsSet.has(dish.id);
                    const priceVnd = getDishPriceForMode(dish, mode);
                    return (
                      <button
                        key={dish.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleDishOnWheel(dish)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-left transition ${
                          selected
                            ? 'border-forest bg-pop-mint/35'
                            : 'border-sand-border bg-cream/60 hover:border-forest/50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                              selected
                                ? 'border-forest bg-forest text-white'
                                : 'border-sand-border bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          </span>
                          {dish.imageUrl && (
                            <img
                              src={dish.imageUrl}
                              alt=""
                              className="h-8 w-8 shrink-0 rounded-lg object-cover"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-forest">{dish.name}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-sage">
                              {dish.representative && (
                                <span className="inline-flex items-center gap-0.5 font-bold text-forest">
                                  <Star className="h-3 w-3 fill-current" strokeWidth={2} />
                                  Đại diện
                                </span>
                              )}
                              {dish.representative && <span aria-hidden="true">•</span>}
                              {dish.healthStatus === 'WARN' ? (
                                <span className="inline-flex items-center gap-1 font-bold text-health-warn">
                                  <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                                  Có lưu ý bệnh lý
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-bold text-health-safe">
                                  <ShieldCheck className="h-3 w-3 shrink-0" strokeWidth={2.2} />
                                  An toàn
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-sand-border bg-white px-2.5 py-0.5 text-xs font-black text-forest tabular-nums">
                          {formatVnd(priceVnd)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
