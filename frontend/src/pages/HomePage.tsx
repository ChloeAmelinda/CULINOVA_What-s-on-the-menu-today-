import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  HeartPulse,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { dishApi, type DishCardDto } from '../api/client';
import { DishCard } from '../components/DishCard';
import { SiteReviewSection } from '../components/SiteReviewSection';
import {
  getHeroEditorialPalette,
  HolidayHeroAccent,
} from '../components/illustrations/HolidayHeroArt';
import { SparkleBurst, WaveDivider } from '../components/illustrations/OlipopIllustrations';
import { useCurrency } from '../context/CurrencyContext';
import { useHealthProfile } from '../context/HealthProfileContext';
import { useTheme } from '../context/ThemeContext';
import type { CuisineType, ItemType } from '../types/culinova';

const STEPS = [
  {
    Icon: Coins,
    title: 'Nhập ngân sách',
    text: 'Chọn số tiền và tiền tệ (VNĐ, USD, JPY, KRW). Tỷ giá đồng bộ tự động qua ExchangeRate-API.',
    badgeBg: 'bg-pop-honey',
  },
  {
    Icon: HeartPulse,
    title: 'Khai báo sức khỏe',
    text: 'Chọn dị ứng và bệnh lý nền. Món chứa thành phần gây dị ứng sẽ được lọc sạch khỏi danh sách của bạn.',
    badgeBg: 'bg-pop-rose',
  },
  {
    Icon: Shuffle,
    title: 'Quay Random',
    text: 'Vòng quay chọn giúp bạn một món vừa túi tiền, hoặc "bẻ lái" sang tự nấu để rẻ hơn.',
    badgeBg: 'bg-pop-mint',
  },
] as const;

const HEALTH_LIGHTS = [
  {
    label: 'Đèn xanh',
    description: 'An toàn với hồ sơ & khớp ngân sách',
    className: 'border-health-safe-border bg-health-safe-bg text-health-safe',
  },
  {
    label: 'Đèn vàng',
    description: 'Cảnh báo mềm bệnh lý nền (Tiểu đường, Dạ dày, Gout, Cao huyết áp)',
    className: 'border-health-warn-border bg-health-warn-bg text-health-warn',
  },
  {
    label: 'Đèn đỏ (BR-08)',
    description:
      'Trùng chất dị ứng, tự động ẩn khỏi danh sách và gợi ý 2–3 món thay thế khi tìm trực tiếp',
    className: 'border-health-danger-border bg-health-danger-bg text-health-danger',
  },
] as const;

const TICKER_ITEMS = [
  'LỌC DỊ ỨNG AN TOÀN THEO HỒ SƠ',
  '40+ MÓN VIỆT – Á – ÂU & ĐỒ UỐNG',
  'ĐÈN SỨC KHỎE THEO BỆNH LÝ NỀN',
  'ĐA TIỀN TỆ VNĐ • USD • JPY • KRW',
  'TỰ NẤU TIẾT KIỆM HAY RA QUÁN TIỆN LỢI',
  'VÒNG QUAY RANDOM CHỌN MÓN TRONG 3 GIÂY',
] as const;

type ItemFilter = '' | ItemType;
type CuisineFilter = '' | CuisineType;

const ITEM_TYPE_TABS: { value: ItemFilter; label: string; sticker?: 'FOOD' | 'DRINK' }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'FOOD', label: 'Món ăn', sticker: 'FOOD' },
  { value: 'DRINK', label: 'Đồ uống', sticker: 'DRINK' },
];

const CUISINE_TABS: { value: CuisineFilter; label: string }[] = [
  { value: '', label: 'Mọi ẩm thực' },
  { value: 'VIET', label: 'Việt' },
  { value: 'ASIA', label: 'Á' },
  { value: 'EUROPE', label: 'Âu' },
];

const EASE_OUT = [0, 0, 0.2, 1] as const;
const SPRING_CTA = { type: 'spring', stiffness: 440, damping: 24 } as const;
const SPRING_PILL = { type: 'spring', stiffness: 420, damping: 30 } as const;
const SPRING_CARD = { type: 'spring', stiffness: 360, damping: 24 } as const;

const HERO_STAGGER_VARIANTS = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
} as const;

const HERO_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE_OUT },
  },
} as const;

const LIGHT_SUNBURST_GRADIENT =
  'conic-gradient(from 0deg, #FDE68A 0 24deg, #FFF9F2 24deg 25.5deg, #BFDBFE 25.5deg 62deg, #FFF9F2 62deg 63.5deg, #FBCFE8 63.5deg 98deg, #FFF9F2 98deg 99.5deg, #A7F3D0 99.5deg 136deg, #FFF9F2 136deg 137.5deg, #FED7AA 137.5deg 172deg, #FFF9F2 172deg 173.5deg, #FDE68A 173.5deg 212deg, #FFF9F2 212deg 213.5deg, #BFDBFE 213.5deg 250deg, #FFF9F2 250deg 251.5deg, #FBCFE8 251.5deg 290deg, #FFF9F2 290deg 291.5deg, #A7F3D0 291.5deg 326deg, #FFF9F2 326deg 327.5deg, #FED7AA 327.5deg 358.5deg, #FFF9F2 358.5deg 360deg)';

const DARK_SUNBURST_GRADIENT =
  'conic-gradient(from 0deg, rgba(253, 224, 71, 0.28) 0 24deg, #162624 24deg 25.5deg, rgba(96, 165, 250, 0.26) 25.5deg 62deg, #162624 62deg 63.5deg, rgba(244, 114, 182, 0.26) 63.5deg 98deg, #162624 98deg 99.5deg, rgba(52, 211, 153, 0.28) 99.5deg 136deg, #162624 136deg 137.5deg, rgba(251, 146, 60, 0.26) 137.5deg 172deg, #162624 172deg 173.5deg, rgba(253, 224, 71, 0.28) 173.5deg 212deg, #162624 212deg 213.5deg, rgba(96, 165, 250, 0.26) 213.5deg 250deg, #162624 250deg 251.5deg, rgba(244, 114, 182, 0.26) 251.5deg 290deg, #162624 290deg 291.5deg, rgba(52, 211, 153, 0.28) 291.5deg 326deg, #162624 326deg 327.5deg, rgba(251, 146, 60, 0.26) 327.5deg 358.5deg, #162624 358.5deg 360deg)';

export function HomePage() {
  const shouldReduceMotion = useReducedMotion();
  const { theme, currentTheme, resolvedColorMode } = useTheme();
  const heroEditorial = getHeroEditorialPalette(theme);
  const { formatVnd } = useCurrency();
  const {
    allergyTagIds,
    conditionTagIds,
    loading: profileLoading,
  } = useHealthProfile();

  const carouselRef = useRef<HTMLDivElement>(null);
  const [itemType, setItemType] = useState<ItemFilter>('');
  const [cuisineType, setCuisineType] = useState<CuisineFilter>('');
  const [dishes, setDishes] = useState<DishCardDto[]>([]);
  const [fetchedKey, setFetchedKey] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [slowQueryKey, setSlowQueryKey] = useState('');

  const queryKey = `${itemType}|${cuisineType}|${allergyTagIds.join(',')}|${conditionTagIds.join(',')}|${reloadTick}`;
  const loading = profileLoading || fetchedKey !== queryKey;
  const slowLoading = loading && slowQueryKey === queryKey;
  const isDark = resolvedColorMode === 'dark';

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => {
      setSlowQueryKey(queryKey);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [loading, queryKey]);

  useEffect(() => {
    if (profileLoading) return;
    let active = true;
    dishApi
      .list({
        itemType: itemType || undefined,
        cuisineType: cuisineType || undefined,
        mode: 'COOK',
        allergyTagIds,
        conditionTagIds,
      })
      .then((res) => {
        if (!active) return;
        setLoadError('');
        setDishes(res.dishes);
        if (carouselRef.current) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
        }
      })
      .catch(() => {
        if (!active) return;
        setLoadError(
          'Máy chủ đang khởi động hoặc tạm gián đoạn kết nối. Vui lòng đợi vài giây rồi bấm Thử lại.',
        );
      })
      .finally(() => {
        if (active) setFetchedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [itemType, cuisineType, allergyTagIds, conditionTagIds, profileLoading, queryKey]);

  const scrollCarousel = (direction: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
  };

  const hasActiveFilters = itemType !== '' || cuisineType !== '';

  const resetFilters = () => {
    setItemType('');
    setCuisineType('');
  };

  const pill = (active: boolean) =>
    `relative min-h-[36px] cursor-pointer rounded-full border px-4 py-1.5 text-xs font-extrabold transition-colors sm:text-sm ${
      active
        ? 'border-transparent text-white'
        : 'border-forest/35 bg-transparent text-forest hover:bg-white'
    }`;

  return (
    <div className="w-full overflow-x-clip">
      {/* FULL-BLEED OLIPOP EDITORIAL HERO: Cột trái thông điệp & CTA, Cột phải bố cục ảnh món ăn xếp lớp tinh tế */}
      <section aria-label="Giới thiệu Culinova" className="relative overflow-hidden">
        <div className="grid md:grid-cols-2">
          {/* Cột trái: Nền động --hero-left */}
          <div
            className="relative flex flex-col items-center justify-center gap-5 px-6 pt-12 pb-20 text-center text-white transition-colors duration-500 sm:px-10 md:px-14 md:pt-16 md:pb-24"
            style={{ backgroundColor: 'var(--hero-left)' }}
          >
            {/* Lớp lóe chuyển màu mượt khi đổi Theme */}
            <AnimatePresence mode="sync">
              <motion.div
                key={theme}
                aria-hidden="true"
                initial={shouldReduceMotion ? false : { opacity: 0.25, scale: 0.96 }}
                animate={{ opacity: 0, scale: 1.06 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: EASE_OUT }}
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 25% 30%, rgba(255,255,255,0.28), transparent 65%)',
                }}
              />
            </AnimatePresence>

            <motion.div
              variants={HERO_STAGGER_VARIANTS}
              initial={shouldReduceMotion ? false : 'hidden'}
              animate="visible"
              className="relative z-10 flex max-w-lg flex-col items-center gap-4"
            >
              <motion.span
                variants={HERO_ITEM_VARIANTS}
                className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-black/15 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white uppercase backdrop-blur-xs"
              >
                <SparkleBurst className="h-3.5 w-3.5" color="var(--cta-bg)" />
                {currentTheme.group === 'holiday'
                  ? `${currentTheme.emoji} ${currentTheme.label}`
                  : 'Hôm nay ăn gì, uống gì?'}
              </motion.span>

              <motion.h1
                variants={HERO_ITEM_VARIANTS}
                className="font-display text-4xl leading-[1.03] font-black tracking-tight sm:text-5xl md:text-6xl"
              >
                Ngon đúng gu.
                <br />
                Chuẩn túi tiền.
              </motion.h1>

              <motion.p
                variants={HERO_ITEM_VARIANTS}
                className="max-w-md text-sm leading-relaxed text-white/90 sm:text-base"
              >
                40+ món Việt–Á–Âu &amp; đồ uống khớp ngân sách của bạn, lọc cứng dị ứng 100% và cảnh báo bệnh lý nền tức thì.
              </motion.p>

              {/* Nút CTA chính & phụ căn giữa */}
              <motion.div
                variants={HERO_ITEM_VARIANTS}
                className="flex flex-wrap items-center justify-center gap-3 pt-1"
              >
                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.04, y: -2 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  transition={SPRING_CTA}
                >
                  <Link
                    to="/random"
                    style={{ backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-7 py-3 text-sm font-extrabold shadow-md transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Shuffle className="h-4 w-4" /> Quay Random ngay!
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { scale: 1.03, y: -2 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  transition={SPRING_CTA}
                >
                  <Link
                    to="/explore"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-white/85 px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-white hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Khám phá &amp; lọc giá <ArrowRight className="h-4 w-4" />
                  </Link>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          {/* Cột phải: Bố cục ảnh món ăn xếp lớp Editorial sang trọng & gọn mắt */}
          <div
            className="relative flex min-h-[410px] items-center justify-center overflow-hidden px-6 pt-10 pb-20 transition-colors duration-500 sm:px-10 md:min-h-[500px] md:pt-12 md:pb-24"
            style={{ backgroundColor: 'var(--hero-right)' }}
          >
            {/* Vầng sáng studio dịu phía sau cụm ảnh */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle at 52% 48%, ${heroEditorial.glowColor}, transparent 64%)`,
              }}
            />

            {/* 1–2 họa tiết vector nét mảnh tinh tế theo chủ đề */}
            <HolidayHeroAccent theme={theme} />

            {/* Cụm ảnh Editorial xếp lớp 3 món thật + 1 badge giá + 1 tem Lọc dị ứng 100% */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
              className="relative z-10 w-full max-w-[420px]"
            >
              {/* Điểm nhấn lễ hội gọn đẹp (chỉ hiện ở 5 chủ đề Ngày lễ) */}
              {heroEditorial.holidayBadge && (
                <div className="mb-3 flex justify-center md:justify-start">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-md"
                    style={{
                      backgroundColor: heroEditorial.holidayBadge.bg,
                      color: heroEditorial.holidayBadge.ink,
                    }}
                  >
                    <span aria-hidden="true">{heroEditorial.holidayBadge.emoji}</span>
                    <span>{heroEditorial.holidayBadge.label}</span>
                  </span>
                </div>
              )}

              <div className="relative mx-auto h-[310px] w-full max-w-[390px] sm:h-[348px]">
                {/* Ảnh chính: Phở bò tái (trái, cao & nổi bật nhất) */}
                <div className="absolute top-3 left-0 z-10 h-[256px] w-[62%] overflow-hidden rounded-3xl border-2 border-white/85 bg-white shadow-[0_24px_48px_-14px_rgba(0,0,0,0.45)] sm:h-[290px]">
                  <img
                    src="/images/dishes/pho-bo.jpg"
                    alt="Phở bò tái nóng hổi"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Ảnh xếp lớp 2: Matcha Latte (trên phải) */}
                <div className="absolute top-0 right-0 z-20 h-[156px] w-[46%] overflow-hidden rounded-3xl border-2 border-white/90 bg-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.42)] sm:h-[176px]">
                  <img
                    src="/images/dishes/matcha-latte.jpg"
                    alt="Matcha Latte sữa tươi"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Ảnh xếp lớp 3: Trà đào cam sả (dưới phải) */}
                <div className="absolute right-3 bottom-2 z-20 h-[132px] w-[42%] overflow-hidden rounded-3xl border-2 border-white/90 bg-white shadow-[0_18px_36px_-10px_rgba(0,0,0,0.4)] sm:h-[148px]">
                  <img
                    src="/images/dishes/tra-dao-cam-sa.jpg"
                    alt="Trà đào cam sả thanh mát"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* 1 tem răng cưa duy nhất: Lọc dị ứng 100% (1 chuyển động GPU êm ái, tôn trọng reduced-motion) */}
                <motion.span
                  animate={shouldReduceMotion ? undefined : { y: [0, -5, 0], rotate: [10, 14, 10] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="stamp absolute -top-4 -right-3 z-30 flex h-19 w-19 items-center justify-center p-2 text-center text-[10px] leading-tight font-black text-white shadow-lg sm:h-21 sm:w-21 sm:text-[11px]"
                  style={{ backgroundColor: heroEditorial.stampBg }}
                >
                  Lọc dị ứng 100%
                </motion.span>

                {/* 1 badge giá ngân sách gọn đẹp ở góc dưới trái */}
                <div className="absolute bottom-0 left-3 z-30 inline-flex items-center gap-2 rounded-full border border-white/90 bg-[#FFF9F2] px-4 py-2 text-xs font-black text-[#14433D] shadow-[0_14px_30px_-8px_rgba(0,0,0,0.4)] sm:text-sm">
                  <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                  <span className="tabular-nums">Chỉ từ {formatVnd(25000)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Đáy Hero: Dải sóng WaveDivider chuyển mượt sang nền --bg-cream */}
        <div className="pointer-events-none absolute right-0 -bottom-px left-0 z-20">
          <WaveDivider fill="var(--bg-cream)" className="h-10 sm:h-14 md:h-16" />
        </div>
      </section>

      {/* OLIPOP TICKER RIBBON: Dải chữ chạy liên tục (GPU marquee) */}
      <section
        aria-label="Điểm nổi bật của Culinova"
        className="overflow-hidden border-y border-forest/15 py-3 transition-colors duration-500"
        style={{ backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
      >
        <div className="overflow-hidden motion-reduce:overflow-x-auto">
          <div className="marquee flex w-max items-center hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]">
            <div className="flex shrink-0 items-center gap-6 px-3">
              {TICKER_ITEMS.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-6 text-xs font-black tracking-wider uppercase sm:text-sm"
                >
                  <span>{item}</span>
                  <SparkleBurst className="h-4 w-4" color="currentColor" />
                </span>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-6 px-3" aria-hidden="true">
              {TICKER_ITEMS.map((item) => (
                <span
                  key={`dup-${item}`}
                  className="inline-flex items-center gap-6 text-xs font-black tracking-wider uppercase sm:text-sm"
                >
                  <span>{item}</span>
                  <SparkleBurst className="h-4 w-4" color="currentColor" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* OLIPOP COLLECTIONS CAROUSEL: Điều hướng trái/phải mượt, luôn hiện giá & khung ảnh bo góc sắc nét */}
      <section id="bo-loc-trang-chu" className="mx-auto max-w-7xl space-y-6 px-4 py-14">
        <div className="flex flex-col items-center space-y-3 text-center">
          <h2 className="font-display text-3xl font-black text-forest md:text-5xl">
            Gợi ý an toàn khớp túi tiền
          </h2>

          {/* Pill tabs phân loại & ẩm thực căn giữa với sliding pill mượt */}
          <div
            className="flex flex-wrap items-center justify-center gap-2 pt-1"
            role="group"
            aria-label="Phân loại nhanh món ăn và đồ uống"
          >
            {ITEM_TYPE_TABS.map((tab) => {
              const active = itemType === tab.value;
              return (
                <motion.button
                  key={`top-${tab.value || 'ALL'}`}
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  onClick={() => setItemType(tab.value)}
                  aria-pressed={active}
                  className={pill(active)}
                >
                  {active && (
                    <motion.span
                      layoutId="home-item-type-pill"
                      transition={shouldReduceMotion ? { duration: 0.01 } : SPRING_PILL}
                      className="absolute inset-0 rounded-full bg-forest shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </motion.button>
              );
            })}
            <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-sand-border sm:inline-block" />
            {CUISINE_TABS.filter((t) => t.value !== '').map((tab) => {
              const active = cuisineType === tab.value;
              return (
                <motion.button
                  key={`top-${tab.value}`}
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  onClick={() =>
                    setCuisineType((prev) => (prev === tab.value ? '' : tab.value))
                  }
                  aria-pressed={active}
                  className={pill(active)}
                >
                  {active && (
                    <motion.span
                      layoutId="home-cuisine-pill"
                      transition={shouldReduceMotion ? { duration: 0.01 } : SPRING_PILL}
                      className="absolute inset-0 rounded-full bg-forest shadow-2xs"
                    />
                  )}
                  <span className="relative z-10">Món {tab.label}</span>
                </motion.button>
              );
            })}
          </div>

          <p className="text-xs font-semibold text-sage sm:text-sm">
            {loading
              ? 'Đang lọc thực đơn an toàn theo hồ sơ…'
              : `${dishes.length} món an toàn theo hồ sơ • Bấm mũi tên trái/phải để xem nhanh giá và công thức.`}
          </p>
        </div>

        {/* Carousel tĩnh có nút ← / → (hoặc lỗi / loading + cold-start / rỗng) */}
        {loadError ? (
          <div
            role="alert"
            className="mx-auto flex max-w-2xl flex-col items-center gap-3.5 rounded-3xl border border-health-danger-border bg-health-danger-bg px-6 py-7 text-center text-sm font-semibold text-health-danger"
          >
            <p className="max-w-lg leading-relaxed">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoadError('');
                setReloadTick((t) => t + 1);
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-health-danger px-5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" /> Thử lại
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            <div
              aria-label="Đang tải danh sách món ăn"
              className="flex justify-center gap-6 overflow-hidden px-8 py-4"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex w-54 shrink-0 flex-col gap-3"
                >
                  <div className="skeleton-shimmer h-54 w-54 rounded-3xl" />
                  <div className="skeleton-shimmer h-4 w-36 rounded-full" />
                  <div className="skeleton-shimmer h-3 w-24 rounded-full" />
                  <div className="skeleton-shimmer h-3 w-28 rounded-full" />
                </div>
              ))}
            </div>
            {slowLoading && (
              <p
                role="status"
                className="mx-auto flex w-fit items-center gap-2 rounded-full border border-sand-border px-4 py-2 text-center text-xs font-semibold text-sage"
                style={{ backgroundColor: 'var(--surface-subtle)' }}
              >
                <Clock className="h-3.5 w-3.5 shrink-0 text-forest" />
                <span>
                  Máy chủ miễn phí đang đánh thức (có thể mất ~30–60 giây ở lần truy cập đầu tiên)…
                </span>
              </p>
            )}
          </div>
        ) : dishes.length === 0 ? (
          <div className="surface-card mx-auto flex max-w-xl flex-col items-center gap-3 border-dashed p-10 text-center text-sm text-sage">
            <p>Không có món an toàn nào khớp phân loại này.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border-2 border-forest bg-white px-5 py-2 text-xs font-extrabold text-forest transition hover:bg-forest hover:text-white"
              >
                <RotateCcw className="h-4 w-4" /> Xem lại tất cả món
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="relative">
              {/* Nút điều hướng trái */}
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                transition={SPRING_CTA}
                onClick={() => scrollCarousel(-1)}
                aria-label="Xem các món trước"
                className="absolute top-24 left-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-sand-border bg-white text-forest shadow-md transition-colors hover:border-forest hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:left-2"
              >
                <ChevronLeft className="h-5 w-5" />
              </motion.button>

              {/* Dải món ăn cuộn ngang thủ công */}
              <div
                ref={carouselRef}
                className="flex items-start gap-6 overflow-x-auto scroll-smooth px-12 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {dishes.slice(0, 14).map((d) => (
                  <DishCard key={d.id} dish={d} mode="COOK" compact variant="showcase" />
                ))}
              </div>

              {/* Nút điều hướng phải */}
              <motion.button
                type="button"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                transition={SPRING_CTA}
                onClick={() => scrollCarousel(1)}
                aria-label="Xem các món tiếp theo"
                className="absolute top-24 right-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-sand-border bg-white text-forest shadow-md transition-colors hover:border-forest hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:right-2"
              >
                <ChevronRight className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="text-center">
              <Link
                to="/explore"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full border-2 border-forest bg-white px-6 py-2.5 text-sm font-extrabold text-forest transition hover:bg-forest hover:text-white"
              >
                Khám phá &amp; lọc đầy đủ {dishes.length} món <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Cách hoạt động: Chọn món trong 3 bước (dùng .surface-card đồng bộ Light & Dark) */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="border-y border-sand-border py-16"
        style={{ backgroundColor: 'var(--surface-subtle)' }}
      >
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="font-display text-3xl font-black text-forest md:text-4xl">
              Chọn món trong 3 bước
            </h2>
            <p className="mt-2 text-sm text-sage">
              Từ ngân sách hiện có đến mâm cơm an toàn, gói gọn trong vài giây thao tác.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <motion.div
                key={s.title}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={shouldReduceMotion ? undefined : { y: -4 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  ...SPRING_CARD,
                  opacity: { duration: 0.36, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                  y: { duration: 0.36, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                }}
                className="surface-card surface-card-interactive group flex flex-col p-7"
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border border-sand-border text-forest transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none ${s.badgeBg}`}
                  >
                    <s.Icon className="h-5 w-5" />
                  </span>
                  <span
                    className="heading-ui rounded-full border border-sand-border px-3 py-1 text-xs tabular-nums text-sage"
                    style={{ backgroundColor: 'var(--surface-subtle)' }}
                  >
                    Bước 0{idx + 1}
                  </span>
                </div>
                <h3 className="heading-ui mt-5 text-lg text-forest">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-sage">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* PRESS QUOTE EDITORIAL: Bề mặt thích ứng đẹp & tương phản AA trên cả Light và Dark Mode */}
      <motion.section
        aria-label="Cảm nhận cộng đồng"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className={`relative overflow-hidden py-16 text-center transition-colors duration-500 md:py-22 ${
          isDark ? 'border-b border-sand-border text-[#EAF6F2]' : 'text-white'
        }`}
        style={{
          backgroundColor: isDark ? '#102421' : '#0B5D51',
        }}
      >
        {/* Điểm nhấn Pop-Art tinh giản, dịu mắt & hài hòa Light/Dark */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background: isDark
                ? 'radial-gradient(circle at 50% 0%, rgba(140, 211, 193, 0.14), transparent 65%)'
                : 'radial-gradient(circle at 50% 0%, rgba(166, 236, 98, 0.16), transparent 65%)',
            }}
          />
          <span
            className="absolute top-7 left-[12%] h-3 w-3 rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(253, 224, 71, 0.55)' : '#FDE047' }}
          />
          <span
            className="absolute bottom-8 left-[9%] h-3.5 w-3.5 rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(110, 231, 183, 0.45)' : '#6EE7B7' }}
          />
          <span
            className="absolute top-9 right-[11%] h-3.5 w-3.5 rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(251, 146, 60, 0.5)' : '#FDBA74' }}
          />
          <span
            className="absolute right-[13%] bottom-9 h-3 w-3 rounded-full"
            style={{ backgroundColor: isDark ? 'rgba(244, 114, 182, 0.5)' : '#F9A8D4' }}
          />
          <SparkleBurst
            className="absolute top-5 left-[18%] h-6 w-6 opacity-85"
            color={isDark ? '#8CD3C1' : '#A6EC62'}
          />
          <SparkleBurst
            className="absolute right-[17%] bottom-6 h-6 w-6 opacity-85"
            color={isDark ? '#F9A8D4' : '#FDE047'}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl space-y-5 px-4">
          <div
            className={`flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-extrabold tracking-wider uppercase ${
              isDark ? 'text-[#9ABCB5]' : 'text-white/80'
            }`}
          >
            <span>Bếp Nhà Culinova</span>
            <span>Sức Khỏe &amp; Đời Sống</span>
            <span>Sinh Viên Tiết Kiệm</span>
            <span>Eat Clean VN</span>
          </div>
          <blockquote
            className={`font-display text-2xl leading-snug font-black sm:text-3xl md:text-4xl ${
              isDark ? 'text-[#EAF6F2]' : 'text-white'
            }`}
          >
            “Ăn ngon, vừa túi tiền mà không còn lo dị ứng — mỗi bữa ăn đều nhẹ nhàng như mở hộp quà.”
          </blockquote>
        </div>
      </motion.section>

      {/* NGUYÊN LIỆU THẬT: CTA tương phản cao theo var(--cta-bg)/var(--cta-ink), vòng conic dịu đẹp trong Dark Mode */}
      <motion.section
        aria-label="Nguyên liệu thật minh bạch"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className={`overflow-hidden py-16 transition-colors duration-500 md:py-20 ${
          isDark ? 'border-b border-sand-border' : ''
        }`}
        style={{
          backgroundColor: isDark ? '#1B161D' : '#FCE5DC',
        }}
      >
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-3xl leading-[1.08] font-black text-forest md:text-5xl">
              Nguyên liệu thật.
              <br />
              Minh bạch từng gam.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-forest/85 sm:text-base">
              Mỗi công thức trên Culinova đều tách chi tiết từng nguyên liệu, giá tham khảo thực tế và nhãn dị ứng — giúp bạn chủ động tự nấu tiết kiệm hoặc đóng góp công thức mới.
            </p>
            <div className="pt-2">
              <Link
                to="/contribute"
                style={{ backgroundColor: 'var(--cta-bg)', color: 'var(--cta-ink)' }}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold shadow-md transition-transform duration-200 hover:scale-[1.02] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                  isDark ? 'border border-transparent' : 'border border-forest/20'
                }`}
              >
                Khám phá nguyên liệu &amp; Đóng góp <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Ảnh tròn món ăn kèm vòng tia nắng Pop-Art dịu mắt ở Dark Mode */}
          <div className="flex justify-center">
            <motion.div
              whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
              transition={SPRING_CARD}
              className={`relative flex h-72 w-72 items-center justify-center rounded-full border-2 p-5 shadow-xl sm:h-80 sm:w-80 ${
                isDark ? 'border-sand-border' : 'border-forest/25'
              }`}
              style={{
                background: isDark ? DARK_SUNBURST_GRADIENT : LIGHT_SUNBURST_GRADIENT,
              }}
            >
              <div
                className={`h-full w-full overflow-hidden rounded-full border-4 shadow-inner ${
                  isDark ? 'border-[#162624] bg-[#162624]' : 'border-white bg-white'
                }`}
              >
                <img
                  src="/images/dishes/bun-cha.jpg"
                  alt="Bún chả Hà Nội nguyên liệu tươi ngon"
                  className="h-full w-full object-cover"
                />
              </div>
              <motion.span
                animate={shouldReduceMotion ? undefined : { rotate: [10, 15, 10], y: [0, -3, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                className="stamp absolute -right-2 -bottom-2 flex h-18 w-18 items-center justify-center bg-badge-teal p-1 text-center text-[10.5px] leading-tight font-black text-white shadow-md"
              >
                Đủ giá &amp; dị ứng
              </motion.span>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Đèn sức khỏe */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="bg-cream pt-16 pb-12"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-black text-forest md:text-4xl">
              Đèn sức khỏe — nhìn là biết
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-sage">
              Mỗi món ăn và đồ uống đều tự động đánh giá theo Hồ sơ sức khỏe của bạn. Cảnh báo y tế chỉ mang tính tham khảo.
            </p>
            <Link
              to="/health-profile"
              className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-forest-deep"
            >
              Thiết lập Hồ sơ sức khỏe <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {HEALTH_LIGHTS.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  ...SPRING_CARD,
                  opacity: { duration: 0.34, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                  y: { duration: 0.34, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                }}
                className={`rounded-2xl border p-4 text-sm shadow-2xs transition-shadow duration-200 hover:shadow-sm ${item.className}`}
              >
                <span className="heading-ui">{item.label}</span>
                <span> — {item.description}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Đánh giá trải nghiệm Culinova từ cộng đồng */}
      <SiteReviewSection />
    </div>
  );
}
