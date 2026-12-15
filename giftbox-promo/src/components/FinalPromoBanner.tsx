import { motion } from 'motion/react';
import { ArrowUp, Gift, Sparkles } from 'lucide-react';
import { HERO_TRIO } from '../data/promoData';

export function FinalPromoBanner() {
  return (
    <section
      id="final-banner"
      className="relative overflow-hidden bg-[#590820] pt-20 pb-16 text-[#FFF8E9]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 60%, rgba(240,68,145,0.34) 0%, rgba(89,8,32,0.96) 65%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#18A83E] px-4 py-1 text-xs font-black text-white uppercase shadow-md">
          <Sparkles className="h-3.5 w-3.5" /> Trọn bộ 3D Culinova Gift Box
        </span>

        <h2 className="font-display mt-4 text-4xl font-black text-[#FFF8E9] sm:text-5xl md:text-6xl">
          Mở hộp quà vị ngon ngay hôm nay
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#F8B8D0] sm:text-base">
          Phở bò nóng hổi, Matcha Latte béo mịn và Trà cam thanh mát — tất cả đều sẵn sàng với mức giá dễ yêu.
        </p>

        {/* Bố cục 3D tổng hợp: Hộp quà + 3 món + bục trưng bày kem hồng */}
        <div className="relative mx-auto mt-12 flex max-w-4xl flex-col items-center">
          <div className="relative z-20 flex flex-wrap items-end justify-center gap-4 sm:gap-8">
            <motion.img
              src="/assets/01-main-gift-box.svg"
              alt="Hộp quà hồng sọc xanh Culinova"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="h-44 w-44 drop-shadow-2xl sm:h-56 sm:w-56"
            />
            {HERO_TRIO.map((item, idx) => (
              <motion.div
                key={item.id}
                animate={{ y: [0, idx % 2 === 0 ? -12 : 10, 0] }}
                transition={{ duration: 4 + idx * 0.6, repeat: Infinity, ease: 'easeInOut' }}
                className="flex flex-col items-center"
              >
                <div className="h-28 w-28 overflow-hidden rounded-[26px] border-4 border-[#FFF8E9] bg-[#FFF8E9] shadow-2xl sm:h-36 sm:w-36">
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </div>
                <span className="mt-2 rounded-full bg-[#FFF8E9] px-3 py-0.5 text-[11px] font-black text-[#590820] shadow">
                  {item.priceLabel}
                </span>
              </motion.div>
            ))}
          </div>

          <img
            src="/assets/08-wavy-display-podium.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none -mt-12 w-full max-w-3xl opacity-95 sm:-mt-16"
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <motion.a
            href="#giftbox"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.96 }}
            className="inline-flex items-center gap-2 rounded-full bg-[#18A83E] px-8 py-4 text-sm font-black text-white shadow-[0_12px_30px_rgba(24,168,62,0.5)] hover:bg-[#15803D]"
          >
            <Gift className="h-4 w-4" /> Mở lại Hộp Quà 3D
          </motion.a>
          <a
            href="#hero"
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#F8B8D0]/60 px-6 py-3.5 text-xs font-extrabold text-[#FFF8E9] hover:bg-white/10"
          >
            <ArrowUp className="h-4 w-4" /> Về đầu trang
          </a>
        </div>

        <p className="mt-12 border-t border-white/10 pt-6 text-xs text-[#F8B8D0]/75">
          © {new Date().getFullYear()} Culinova Gift Box Promotional Experience • React + Vite + GSAP ScrollTrigger + Framer Motion
        </p>
      </div>
    </section>
  );
}

