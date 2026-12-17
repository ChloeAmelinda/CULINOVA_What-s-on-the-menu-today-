import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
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
  getHeroBoxPalette,
  HolidayHeroCharacters,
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
    bg: 'bg-pop-honey',
  },
  {
    Icon: HeartPulse,
    title: 'Khai báo sức khỏe',
    text: 'Chọn dị ứng và bệnh lý nền. Món chứa thành phần gây dị ứng sẽ được lọc sạch khỏi danh sách của bạn.',
    bg: 'bg-pop-rose',
  },
  {
    Icon: Shuffle,
    title: 'Quay Random',
    text: 'Vòng quay chọn giúp bạn một món vừa túi tiền, hoặc "bẻ lái" sang tự nấu để rẻ hơn.',
    bg: 'bg-pop-mint',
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

export function HomePage() {
  const shouldReduceMotion = useReducedMotion();
  const { theme, currentTheme, resolvedColorMode } = useTheme();
  const heroBox = getHeroBoxPalette(theme);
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

  const queryKey = `${itemType}|${cuisineType}|${allergyTagIds.join(',')}|${conditionTagIds.join(',')}|${reloadTick}`;
  const loading = profileLoading || fetchedKey !== queryKey;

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
      {/* FULL-BLEED OLIPOP HERO: Cột trái căn giữa chữ trắng & CTA, Cột phải Hộp quà Pop-Art + Ảnh món ăn thật */}
      <section aria-label="Giới thiệu Culinova" className="relative overflow-hidden">
        <div className="grid md:grid-cols-2">
          {/* Cột trái: Nền động --hero-left, bố cục căn giữa chuẩn Olipop */}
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
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/15 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white uppercase"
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
                className="max-w-md text-sm leading-relaxed text-white/95 sm:text-base"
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

          {/* Cột phải: Hộp quà & Nhân vật Lễ hội + Ảnh đồ ăn thật */}
          <div
            className="relative flex min-h-[390px] items-end justify-center overflow-hidden px-6 pt-12 pb-12 transition-colors duration-500 md:min-h-[500px] md:pt-14 md:pb-14"
            style={{ backgroundColor: 'var(--hero-right)' }}
          >
            {/* Hạt sao & chấm tuyết rải nhẹ chuẩn phong cách Olipop Holiday */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <span className="absolute top-[12%] left-[14%] h-2 w-2 rounded-full bg-white/85" />
              <span className="absolute top-[24%] left-[26%] h-1.5 w-1.5 rounded-full bg-white/75" />
              <span className="absolute top-[16%] right-[18%] h-2 w-2 rounded-full bg-white/85" />
              <span className="absolute top-[36%] right-[12%] h-1.5 w-1.5 rounded-full bg-white/80" />
              <span className="absolute top-[48%] left-[10%] h-2 w-2 rounded-full bg-white/75" />
            </div>

            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute top-14 left-10 z-10 md:top-16 md:left-14"
              animate={shouldReduceMotion ? undefined : { rotate: [0, 14, -8, 0], y: [0, -6, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <SparkleBurst className="h-9 w-9 md:h-11 md:w-11" color="#FFFFFF" />
            </motion.div>

            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute top-16 right-8 z-10 md:top-20 md:right-12"
              animate={shouldReduceMotion ? undefined : { rotate: [0, -14, 10, 0], y: [0, 6, 0] }}
              transition={{ duration: 6.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              <SparkleBurst className="h-10 w-10 md:h-12 md:w-12" color="#FFFFFF" />
            </motion.div>

            {/* Đồi nền & Nhân vật lễ hội (Ông già Noel + Cây thông / Bộ xương + Bí ngô / Tết / Trung Thu / Valentine) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-6 -left-12 h-32 rounded-t-[100%] opacity-95 transition-colors duration-500 md:h-36"
              style={{ backgroundColor: heroBox.hillColor }}
            />
            <HolidayHeroCharacters theme={theme} />

            {/* Khung Hộp quà & Món ăn thật */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT }}
              className="relative z-10 flex w-full max-w-[380px] flex-col items-center pb-3"
            >
              {/* Nhóm nắp hộp quà mở nghiêng + 2 ảnh món ăn thật nhô ra từ trong hộp */}
              <div className="relative flex h-44 w-full items-end justify-center sm:h-48">
                {/* Nắp hộp quà nghiêng phía sau đổi màu theo Lễ */}
                <div
                  aria-hidden="true"
                  className="absolute top-3 left-1/2 z-0 h-11 w-[268px] -translate-x-1/2 -rotate-12 rounded-xl shadow-lg sm:w-[300px]"
                  style={{
                    backgroundImage: `repeating-linear-gradient(90deg, ${heroBox.stripeA} 0 18px, ${heroBox.stripeB} 18px 34px)`,
                  }}
                >
                  {/* Nơ trên nắp hộp */}
                  <div className="absolute -top-6 left-1/2 flex -translate-x-1/2 items-end gap-0.5">
                    <span
                      className="h-7 w-9 -rotate-18 rounded-full border-4"
                      style={{ backgroundColor: heroBox.ribbonColor, borderColor: heroBox.bowBorder }}
                    />
                    <span
                      className="h-7 w-9 rotate-18 rounded-full border-4"
                      style={{ backgroundColor: heroBox.ribbonColor, borderColor: heroBox.bowBorder }}
                    />
                  </div>
                </div>

                {/* Món ăn thật bên trái: Phở bò tái */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
                  transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10 -mr-4 translate-y-6 -rotate-8 sm:-mr-3"
                >
                  <div className="h-40 w-32 overflow-hidden rounded-t-3xl rounded-b-xl border-4 border-white bg-white shadow-2xl sm:h-44 sm:w-36">
                    <img
                      src="/images/dishes/pho-bo.jpg"
                      alt="Phở bò tái nóng hổi"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </motion.div>

                {/* Đồ uống thật bên phải: Matcha Latte */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, 5, 0] }}
                  transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10 -ml-4 translate-y-6 rotate-6 sm:-ml-3"
                >
                  <div className="h-40 w-32 overflow-hidden rounded-t-3xl rounded-b-xl border-4 border-white bg-white shadow-2xl sm:h-44 sm:w-36">
                    <img
                      src="/images/dishes/matcha-latte.jpg"
                      alt="Matcha Latte sữa tươi"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </motion.div>
              </div>

              {/* Thân hộp quà sọc đứng đổi màu theo lễ */}
              <div
                className="relative z-20 flex h-44 w-[276px] flex-col items-center justify-center rounded-b-2xl border-t-4 px-4 shadow-2xl sm:h-48 sm:w-[310px]"
                style={{
                  borderColor: heroBox.rimColor,
                  backgroundImage: `repeating-linear-gradient(90deg, ${heroBox.stripeA} 0 18px, ${heroBox.stripeB} 18px 34px)`,
                }}
              >
                {/* Ruy băng dọc chính giữa hộp quà */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 shadow-inner sm:w-12"
                  style={{ backgroundColor: heroBox.ribbonColor }}
                />

                {/* Sticker chữ nổi kiểu Olipop */}
                <div className="relative z-10 -rotate-3 text-center">
                  <span
                    className="font-display block text-2xl leading-[1.08] font-black sm:text-3xl"
                    style={{
                      color: heroBox.stickerText,
                      paintOrder: 'stroke fill',
                      WebkitTextStroke: `10px ${heroBox.stickerStroke}`,
                      filter: 'drop-shadow(0 4px 0 rgba(20, 67, 61, 0.28))',
                    }}
                  >
                    {heroBox.stickerLine1}
                    <br />
                    {heroBox.stickerLine2}
                  </span>
                </div>

                {/* Tem răng cưa góc trên phải hộp quà */}
                <motion.span
                  animate={shouldReduceMotion ? undefined : { y: [0, -4, 0], rotate: [12, 16, 12] }}
                  transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="stamp absolute -top-6 -right-5 z-30 flex h-20 w-20 items-center justify-center p-2 text-center text-[11px] leading-tight font-black text-white shadow-lg sm:h-22 sm:w-22 sm:text-xs"
                  style={{ backgroundColor: heroBox.stampBg }}
                >
                  {heroBox.stampText}
                </motion.span>

                {/* Pill giá nhỏ góc dưới trái */}
                <motion.span
                  animate={shouldReduceMotion ? undefined : { y: [0, 3, 0] }}
                  transition={{ duration: 4.0, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -bottom-3 -left-4 z-30 rounded-full border-2 border-white bg-[#FFF9F2] px-3.5 py-1.5 text-xs font-black text-[#14433D] shadow-md"
                >
                  Chỉ từ {formatVnd(25000)}
                </motion.span>

                {/* Ảnh tròn Trà đào cam sả nổi bật góc dưới phải giống chùm nho Olipop */}
                <motion.div
                  animate={shouldReduceMotion ? undefined : { y: [0, -4, 0], rotate: [6, 9, 6] }}
                  transition={{ duration: 5.0, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -right-6 -bottom-4 z-30 h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-white shadow-xl sm:h-24 sm:w-24"
                >
                  <img
                    src="/images/dishes/tra-dao-cam-sa.jpg"
                    alt="Trà đào cam sả thanh mát"
                    className="h-full w-full object-cover"
                  />
                </motion.div>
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

      {/* OLIPOP COLLECTIONS CAROUSEL: Không tự chạy, điều hướng trái/phải mượt, hover hiện đầy đủ ảnh & giá */}
      <section id="bo-loc-trang-chu" className="mx-auto max-w-7xl space-y-6 px-4 py-14">
        <div className="flex flex-col items-center space-y-3 text-center">
          <h2 className="font-display text-3xl font-black text-forest md:text-5xl">
            Gợi ý an toàn khớp túi tiền
          </h2>

          {/* Pill tabs phân loại & ẩm thực căn giữa chuẩn Olipop với sliding pill mượt */}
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

          <p className="text-xs font-bold text-sage sm:text-sm">
            {loading
              ? 'Đang lọc thực đơn an toàn theo hồ sơ…'
              : `${dishes.length} món an toàn theo hồ sơ • Bấm mũi tên trái/phải để xem và di chuột vào món để xem giá & công thức.`}
          </p>
        </div>

        {/* Carousel tĩnh có nút ← / → giống Olipop (hoặc lỗi / loading / rỗng) */}
        {loadError ? (
          <div
            role="alert"
            className="mx-auto flex max-w-2xl flex-col items-center gap-3 rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-6 text-center text-sm font-bold text-health-danger"
          >
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoadError('');
                setReloadTick((t) => t + 1);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-health-danger px-5 py-2 text-xs font-extrabold text-white transition hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" /> Thử lại
            </button>
          </div>
        ) : loading ? (
          <div
            aria-label="Đang tải danh sách món ăn"
            className="flex justify-center gap-6 overflow-hidden px-8 py-4"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex w-52 shrink-0 flex-col items-center gap-3"
              >
                <div className="skeleton-shimmer h-44 w-44 rounded-full" />
                <div className="skeleton-shimmer h-4 w-32 rounded-full" />
                <div className="skeleton-shimmer h-3 w-24 rounded-full" />
                <div className="skeleton-shimmer h-3 w-28 rounded-full" />
              </div>
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-dashed border-sand-border bg-white p-10 text-center text-sm text-sage">
            <p>Không có món an toàn nào khớp phân loại này.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 border-forest bg-white px-5 py-2 text-xs font-extrabold text-forest transition hover:bg-forest hover:text-white"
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
                className="absolute top-24 left-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-forest/20 bg-white text-forest shadow-md transition-colors hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:left-2"
              >
                <ChevronLeft className="h-5 w-5" />
              </motion.button>

              {/* Dải món ăn cuộn ngang thủ công (không tự xoay) */}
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
                className="absolute top-24 right-1 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-forest/20 bg-white text-forest shadow-md transition-colors hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:right-2"
              >
                <ChevronRight className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="text-center">
              <Link
                to="/explore"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 border-forest bg-white px-6 py-2.5 text-sm font-extrabold text-forest transition hover:bg-forest hover:text-white"
              >
                Khám phá &amp; lọc đầy đủ {dishes.length} món <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Cách hoạt động: Chọn món trong 3 bước */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="border-y border-sand-border bg-white py-14"
      >
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-center text-3xl font-black text-forest md:text-4xl">
            Chọn món trong 3 bước
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, idx) => (
              <motion.div
                key={s.title}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={shouldReduceMotion ? undefined : { y: -5, scale: 1.015 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  ...SPRING_CARD,
                  opacity: { duration: 0.36, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                  y: { duration: 0.36, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                }}
                className={`group rounded-2xl p-6 shadow-2xs transition-shadow duration-200 hover:shadow-md ${s.bg}`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-white transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none">
                    <s.Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-4xl font-black text-forest/30" aria-hidden="true">0{idx + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-forest">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-sage">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* OLIPOP SECTION 1: Press Quote & Pop-Art Stars/Confetti (ảnh 1 Olipop) */}
      <motion.section
        aria-label="Cảm nhận cộng đồng"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="relative overflow-hidden py-16 text-center text-white transition-colors duration-500 md:py-22"
        style={{ backgroundColor: '#007B66' }}
      >
        {/* Hạt tròn & ngôi sao Pop-art trang trí 2 bên giống Olipop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <span className="absolute top-6 left-[12%] h-4 w-4 rounded-full border-2 border-[#14433D] bg-[#FDE047]" />
          <span className="absolute top-[52%] left-[8%] h-3.5 w-3.5 rounded-full border-2 border-[#14433D] bg-[#6EE7B7]" />
          <span className="absolute bottom-7 left-[10%] h-5 w-5 rounded-full border-2 border-[#14433D] bg-[#BFDBFE]" />
          <span className="absolute top-7 right-[13%] h-3.5 w-3.5 rounded-full border-2 border-[#14433D] bg-[#FB923C]" />
          <span className="absolute top-[22%] right-[9%] h-5 w-5 rounded-full border-2 border-[#14433D] bg-[#60A5FA]" />
          <span className="absolute right-[11%] bottom-8 h-4 w-4 rounded-full border-2 border-[#14433D] bg-[#FDE047]" />
          <SparkleBurst className="absolute top-4 left-[18%] h-7 w-7 opacity-95" color="#FF6B9D" />
          <SparkleBurst className="absolute right-[15%] bottom-6 h-7 w-7 opacity-95" color="#FF6B9D" />
        </div>

        <div className="relative z-10 mx-auto max-w-3xl space-y-5 px-4">
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-black tracking-wider text-white/80 uppercase">
            <span>Bếp Nhà Culinova</span>
            <span className="font-display text-sm italic normal-case">Sức Khỏe &amp; Đời Sống</span>
            <span>Sinh Viên Tiết Kiệm</span>
            <span>Eat Clean VN</span>
          </div>
          <blockquote className="font-display text-2xl leading-snug font-black text-white sm:text-3xl md:text-4xl">
            “Ăn ngon, vừa túi tiền mà không còn lo dị ứng — mỗi bữa ăn đều nhẹ nhàng như mở hộp quà.”
          </blockquote>
        </div>
      </motion.section>

      {/* OLIPOP SECTION 2: Nguyên liệu thật & tia nắng Pop-Art (ảnh 3 Olipop) */}
      <motion.section
        aria-label="Nguyên liệu thật minh bạch"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="overflow-hidden py-14 transition-colors duration-500 md:py-20"
        style={{
          backgroundColor: resolvedColorMode === 'dark' ? '#2A181F' : '#F8B4B4',
        }}
      >
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-3xl leading-[1.1] font-black text-forest md:text-5xl">
              Nguyên liệu thật.
              <br />
              Minh bạch từng gam.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-forest/85 sm:text-base">
              Mỗi công thức trên Culinova đều tách chi tiết từng nguyên liệu, giá tham khảo thực tế và nhãn dị ứng — giúp bạn chủ động tự nấu tiết kiệm hoặc đóng góp công thức mới.
            </p>
            <div className="pt-1">
              <Link
                to="/contribute"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#14433D] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:scale-[1.02] hover:bg-[#0E302C]"
              >
                Khám phá nguyên liệu &amp; Đóng góp <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Ảnh tròn món ăn kèm vòng tia nắng Pop-art giống Olipop */}
          <div className="flex justify-center">
            <motion.div
              whileHover={shouldReduceMotion ? undefined : { scale: 1.03, rotate: 2 }}
              transition={SPRING_CARD}
              className="relative flex h-72 w-72 items-center justify-center rounded-full border-4 border-[#14433D] p-5 shadow-xl sm:h-80 sm:w-80"
              style={{
                background:
                  'conic-gradient(from 0deg, #FDE047 0 22deg, #14433D 22deg 23deg, #60A5FA 23deg 58deg, #14433D 58deg 59deg, #F9A8D4 59deg 92deg, #14433D 92deg 93deg, #34D399 93deg 130deg, #14433D 130deg 131deg, #FB923C 131deg 165deg, #14433D 165deg 166deg, #FDE047 166deg 205deg, #14433D 205deg 206deg, #60A5FA 206deg 245deg, #14433D 245deg 246deg, #F9A8D4 246deg 288deg, #14433D 288deg 289deg, #34D399 289deg 325deg, #14433D 325deg 326deg, #FB923C 326deg 359deg, #14433D 359deg 360deg)',
              }}
            >
              <div className="h-full w-full overflow-hidden rounded-full border-4 border-white bg-white shadow-inner">
                <img
                  src="/images/dishes/bun-cha.jpg"
                  alt="Bún chả Hà Nội nguyên liệu tươi ngon"
                  className="h-full w-full object-cover"
                />
              </div>
              <motion.span
                animate={shouldReduceMotion ? undefined : { rotate: [12, 17, 12], y: [0, -3, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="stamp absolute -right-2 -bottom-2 flex h-18 w-18 items-center justify-center bg-[#007B66] p-1 text-center text-[11px] leading-tight font-black text-white shadow-md"
              >
                ĐỦ GIÁ &amp; DỊ ỨNG
              </motion.span>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Đèn sức khỏe */}
      <motion.section
        initial={shouldReduceMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="bg-cream pt-14 pb-10"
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
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-forest-deep"
            >
              Thiết lập Hồ sơ sức khỏe <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {HEALTH_LIGHTS.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.01 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  ...SPRING_CARD,
                  opacity: { duration: 0.34, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                  y: { duration: 0.34, delay: shouldReduceMotion ? 0 : Math.min(idx * 0.08, 0.24), ease: EASE_OUT },
                }}
                className={`rounded-2xl border p-4 shadow-2xs transition-shadow duration-200 hover:shadow-sm ${item.className}`}
              >
                <b>{item.label}</b> — {item.description}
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
