import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Gift, Sparkles, Star } from 'lucide-react';
import { HERO_TRIO } from '../data/promoData';

const BURST_STARS = [
  { x: -190, y: -135, color: '#A6EC62', size: 22, rot: -35 },
  { x: -135, y: -175, color: '#F8B8D0', size: 16, rot: 20 },
  { x: -70, y: -200, color: '#FFF8E9', size: 18, rot: -15 },
  { x: 0, y: -215, color: '#18A83E', size: 24, rot: 45 },
  { x: 80, y: -195, color: '#F04491', size: 18, rot: -25 },
  { x: 145, y: -165, color: '#A6EC62', size: 20, rot: 30 },
  { x: 200, y: -125, color: '#FFF8E9', size: 16, rot: -40 },
  { x: -210, y: -60, color: '#F04491', size: 14, rot: 15 },
  { x: 215, y: -55, color: '#F8B8D0', size: 15, rot: -20 },
];

export function InteractiveGiftBoxSection() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      id="giftbox"
      className="relative overflow-hidden bg-[#590820] py-24 text-[#FFF8E9]"
    >
      {/* Ảnh nền trang trí 05 mờ dịu */}
      <img
        src="/assets/05-floating-decorations.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-screen"
      />

      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F8B8D0]/40 bg-white/10 px-4 py-1 text-xs font-extrabold text-[#FFF8E9] uppercase">
          <Gift className="h-3.5 w-3.5 text-[#A6EC62]" /> Trải nghiệm tương tác 3D
        </span>

        <h2 className="font-display mt-3 text-3xl font-black text-[#FFF8E9] sm:text-5xl">
          Chạm vào Hộp Quà để mở bất ngờ!
        </h2>
        <p className="mt-2 max-w-lg text-sm text-[#F8B8D0] sm:text-base">
          {isOpen
            ? 'Tuyệt vời! Ba món ngon chủ lực và ưu đãi giá dễ yêu đã xuất hiện — bấm lần nữa để đóng hộp.'
            : 'Nhấn trực tiếp vào chiếc hộp quà sọc hồng bên dưới để kích hoạt hiệu ứng mở nắp 3D và khám phá bên trong.'}
        </p>

        {/* Sân khấu Hộp Quà Tương Tác Thực */}
        <div className="relative mt-16 flex min-h-[380px] w-full flex-col items-center justify-end sm:min-h-[420px]">
          {/* Hiệu ứng sao bung tỏa khi mở */}
          <AnimatePresence>
            {isOpen &&
              BURST_STARS.map((st, idx) => (
                <motion.span
                  key={idx}
                  aria-hidden="true"
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{ x: st.x, y: st.y, scale: 1, opacity: 1, rotate: st.rot }}
                  exit={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 16, delay: idx * 0.03 }}
                  className="pointer-events-none absolute bottom-32 z-10"
                >
                  <Star
                    style={{ width: st.size, height: st.size, color: st.color, fill: st.color }}
                  />
                </motion.span>
              ))}
          </AnimatePresence>

          {/* 3 Sản phẩm trồi lên từ bên trong hộp */}
          <AnimatePresence>
            {isOpen && (
              <div className="pointer-events-none absolute bottom-36 z-20 flex items-end justify-center gap-3 sm:gap-7">
                {HERO_TRIO.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ y: 120, scale: 0.25, opacity: 0 }}
                    animate={{
                      y: idx === 1 ? -46 : -14,
                      scale: 1,
                      opacity: 1,
                      rotate: idx === 0 ? -7 : idx === 2 ? 7 : 0,
                    }}
                    exit={{ y: 100, scale: 0.2, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 + idx * 0.09 }}
                    className="flex flex-col items-center"
                  >
                    <div className="h-24 w-24 overflow-hidden rounded-3xl border-4 border-[#FFF8E9] bg-[#FFF8E9] shadow-[0_18px_36px_rgba(0,0,0,0.45)] sm:h-36 sm:w-36">
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                    <span className="mt-2 rounded-full bg-[#FFF8E9] px-3 py-1 text-[11px] font-black text-[#590820] shadow-md">
                      {item.name} • {item.priceLabel}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>

          {/* Nút Hộp Quà 3D Click Thực */}
          <motion.button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Đóng hộp quà 3D' : 'Nhấn để mở hộp quà 3D'}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            className="perspective-1200 group relative z-30 flex cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFF8E9]"
          >
            {/* Quầng sáng xanh khi mở */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: isOpen ? 0.95 : 0, scale: isOpen ? 1.25 : 0.4 }}
              transition={{ duration: 0.45 }}
              className="pointer-events-none absolute -top-24 h-56 w-80 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(166,236,98,0.8) 0%, rgba(24,168,62,0.35) 55%, transparent 75%)',
              }}
            />

            {/* Nắp hộp xoay 3D */}
            <motion.div
              animate={
                isOpen
                  ? { y: -56, x: -24, rotate: -22, scale: 1.02 }
                  : { y: [0, -5, 0], x: 0, rotate: [0, -1.5, 1.5, 0] }
              }
              transition={
                isOpen
                  ? { type: 'spring', stiffness: 260, damping: 18 }
                  : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
              }
              className="relative z-20 h-13 w-72 rounded-2xl border-b-4 border-[#F8B8D0] shadow-2xl sm:w-88"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #F04491 0 20px, #F8B8D0 20px 38px)',
              }}
            >
              <div className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 bg-[#18A83E]" />
              {/* Nơ xanh nảy */}
              <motion.div
                animate={isOpen ? { scale: [1, 1.25, 1], rotate: [0, 12, 0] } : { scale: 1 }}
                transition={{ duration: 0.5 }}
                className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-end gap-0.5"
              >
                <span className="h-8 w-11 -rotate-20 rounded-full border-4 border-[#14532D] bg-[#18A83E]" />
                <span className="h-8 w-11 rotate-20 rounded-full border-4 border-[#14532D] bg-[#22C55E]" />
              </motion.div>
            </motion.div>

            {/* Thân hộp */}
            <div
              className="relative -mt-2 flex h-36 w-68 flex-col items-center justify-center rounded-b-[30px] border-t-4 border-[#FFF8E9]/70 shadow-[0_26px_50px_rgba(20,2,8,0.7)] sm:h-40 sm:w-82"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #F04491 0 20px, #F8B8D0 20px 38px)',
              }}
            >
              <div className="absolute inset-y-0 left-1/2 w-12 -translate-x-1/2 bg-[#18A83E]" />
              <span className="relative z-10 inline-flex items-center gap-2 rounded-full border-2 border-[#FFF8E9] bg-[#FFF8E9] px-5 py-2 text-xs font-black text-[#590820] shadow-lg sm:text-sm">
                <Sparkles className="h-4 w-4 text-[#18A83E]" />
                {isOpen ? 'Bấm để đóng hộp' : 'Nhấn mở Hộp Quà!'}
              </span>
            </div>
          </motion.button>
        </div>

        {/* Thẻ ưu đãi thực tế hé lộ khi mở hộp */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22 }}
              className="mt-8 flex max-w-2xl flex-wrap items-center justify-between gap-4 rounded-[28px] border-2 border-[#A6EC62] bg-[#FFF8E9] px-6 py-5 text-left text-[#14433D] shadow-2xl"
            >
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-[#18A83E] px-3 py-0.5 text-[11px] font-black text-white uppercase">
                  Quà tặng thực đơn Culinova
                </span>
                <h3 className="font-display text-2xl font-black text-[#590820]">
                  Món ngon chuẩn vị chỉ từ 18.000 ₫ – 48.000 ₫
                </h3>
                <p className="text-xs font-medium text-[#4A635E]">
                  Trọn bộ Phở bò tái, Matcha Latte, Trà cam đào và hơn 40 món Việt–Á–Âu minh bạch chi phí &amp; dị ứng.
                </p>
              </div>
              <a
                href="#gallery"
                className="rounded-full bg-[#F04491] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#590820]"
              >
                Xem bộ sưu tập →
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

