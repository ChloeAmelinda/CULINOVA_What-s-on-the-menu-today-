import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import { ArrowDown, RotateCcw, Sparkles } from 'lucide-react';
import { HERO_TRIO } from '../data/promoData';

export function HeroGiftBoxSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      if (prefersReduced) {
        gsap.set('.hero-lid', { rotate: -18, y: -38, x: -12 });
        gsap.set('.hero-glow', { opacity: 0.9, scale: 1 });
        gsap.set('.hero-product-card', { opacity: 1, y: 0, scale: 1 });
        gsap.set('.hero-mini-deco', { opacity: 1, scale: 1 });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // 1. Hộp quà 3D xuất hiện giữa sân khấu & nhấp nhô nhẹ
      tl.fromTo(
        '.hero-gift-stage',
        { scale: 0.72, y: 50, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.6)' },
      )
        // 2. Ruy-băng xoay & nắp hộp rung lắc tạo kịch tính
        .to('.hero-ribbon-bow', { rotate: 14, scale: 1.12, duration: 0.16 })
        .to('.hero-lid', { rotate: -5, duration: 0.09 })
        .to('.hero-lid', { rotate: 5, duration: 0.09 })
        .to('.hero-lid', { rotate: -4, duration: 0.08 })
        .to('.hero-ribbon-bow', { rotate: 0, scale: 1, duration: 0.12 })
        // 3. Nắp hộp mở tung với xoay 3D thực tế
        .to('.hero-lid', {
          y: -52,
          x: -18,
          rotate: -20,
          rotateX: 28,
          duration: 0.65,
          ease: 'back.out(1.9)',
        })
        // 4. Ánh sáng xanh kỳ diệu bùng nổ từ bên trong hộp
        .fromTo(
          '.hero-glow',
          { opacity: 0, scale: 0.3 },
          { opacity: 1, scale: 1.18, duration: 0.55, ease: 'power2.out' },
          '-=0.45',
        )
        // 5. Ba sản phẩm chủ lực (Phở bò, Matcha, Trà cam) bay vọt ra và đáp lên bục trưng bày màu kem
        .fromTo(
          '.hero-product-card',
          { y: 120, scale: 0.35, opacity: 0, rotate: (i) => (i - 1) * 18 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            rotate: (i) => (i === 0 ? -5 : i === 2 ? 5 : 0),
            duration: 0.85,
            stagger: 0.12,
            ease: 'back.out(1.5)',
          },
          '-=0.35',
        )
        // 6. Hộp quà mini và sao bay tỏa quanh màn hình
        .fromTo(
          '.hero-mini-deco',
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.6, stagger: 0.08, ease: 'back.out(2)' },
          '-=0.55',
        );

      // Chuyển động nhấp nhô liên tục cho hộp quà & xoay nhẹ cho 3 món
      gsap.to('.hero-box-bob', {
        y: -8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 1.5,
      });

      gsap.to('.hero-product-float', {
        y: -10,
        rotation: '+=2.5',
        duration: 3.1,
        stagger: 0.35,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 2.0,
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [replayKey]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex min-h-[92vh] flex-col justify-between overflow-hidden bg-[#590820] pt-8 pb-24 text-[#FFF8E9]"
    >
      {/* Nền Deep Burgundy có ánh sáng trung tâm + hình trang trí nổi */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(240, 68, 145, 0.28) 0%, rgba(89, 8, 32, 0.96) 58%, #3B0414 100%)',
        }}
      />

      {/* Sao & đốm sáng nền bay lơ lửng */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="animate-sparkle absolute top-[14%] left-[9%] h-3.5 w-3.5 rounded-full bg-[#F8B8D0]" />
        <span className="animate-sparkle absolute top-[24%] right-[11%] h-4 w-4 rounded-full bg-[#18A83E]" style={{ animationDelay: '0.6s' }} />
        <span className="animate-sparkle absolute top-[46%] left-[5%] h-2.5 w-2.5 rounded-full bg-[#FFF8E9]" style={{ animationDelay: '1.1s' }} />
        <span className="animate-sparkle absolute top-[55%] right-[7%] h-3 w-3 rounded-full bg-[#F04491]" style={{ animationDelay: '1.5s' }} />
        <img
          src="/assets/06-multiple-gift-boxes.svg"
          alt=""
          className="hero-mini-deco animate-float-slow absolute top-[18%] left-[3%] hidden w-28 opacity-85 lg:block"
        />
        <img
          src="/assets/06-multiple-gift-boxes.svg"
          alt=""
          className="hero-mini-deco animate-float-reverse absolute top-[22%] right-[3%] hidden w-28 -scale-x-100 opacity-85 lg:block"
        />
      </div>

      {/* Nội dung chính Hero */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 text-center">
        <motion.span
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 rounded-full border border-[#F8B8D0]/40 bg-black/20 px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#FFF8E9] uppercase backdrop-blur-xs"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#A6EC62]" />
          Hộp Quà Ẩm Thực 3D • Culinova
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="font-display mt-4 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-[#FFF8E9] drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] sm:text-6xl lg:text-7xl"
        >
          Ngon đúng gu –{' '}
          <span className="text-[#F8B8D0]">Chuẩn túi tiền</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-4 max-w-xl text-sm leading-relaxed font-medium text-[#FFF8E9]/90 sm:text-base md:text-lg"
        >
          Khám phá những món ngon và thức uống hấp dẫn với mức giá dễ yêu.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
          className="mt-6 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href="#featured"
            className="inline-flex items-center gap-2 rounded-full bg-[#18A83E] px-7 py-3.5 text-sm font-extrabold text-white shadow-[0_10px_28px_rgba(24,168,62,0.45)] transition hover:scale-105 hover:bg-[#15803D]"
          >
            Khám phá ngay <ArrowDown className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[#F8B8D0]/60 bg-white/10 px-5 py-3 text-xs font-extrabold text-[#FFF8E9] backdrop-blur-xs transition hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Mở lại hộp quà
          </button>
        </motion.div>

        {/* SÂN KHẤU 3D MỞ HỘP QUÀ + 3 SẢN PHẨM BAY RA ĐÁP LÊN BỤC KEM */}
        <div className="hero-gift-stage perspective-1200 relative mt-10 flex w-full max-w-4xl flex-col items-center">
          {/* Ánh sáng xanh lấp lánh bùng nổ từ trong hộp */}
          <img
            src="/assets/09-magical-green-sparkles.svg"
            alt=""
            aria-hidden="true"
            className="hero-glow pointer-events-none absolute -top-14 left-1/2 z-0 w-[520px] max-w-[95vw] -translate-x-1/2 opacity-0"
          />

          {/* 3 Sản phẩm bay ra đáp lên bục kem nổi */}
          <div className="relative z-20 grid w-full max-w-3xl grid-cols-3 items-end gap-3 px-2 sm:gap-6">
            {HERO_TRIO.map((item, idx) => (
              <div
                key={item.id}
                className={`hero-product-card flex flex-col items-center ${idx === 1 ? '-translate-y-4 sm:-translate-y-7' : ''}`}
              >
                <div className="hero-product-float group relative flex flex-col items-center">
                  <div className="relative h-28 w-28 overflow-hidden rounded-[26px] border-4 border-[#FFF8E9] bg-[#FFF8E9] shadow-[0_18px_36px_rgba(0,0,0,0.42)] sm:h-40 sm:w-40 md:h-44 md:w-44">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                  </div>
                  {/* Bục trưng bày màu kem & hồng pastel */}
                  <div className="-mt-3 flex flex-col items-center rounded-2xl border-2 border-[#F8B8D0] bg-[#FFF8E9] px-3 py-1.5 text-[#14433D] shadow-lg sm:px-4">
                    <span className="line-clamp-1 text-[11px] font-black sm:text-xs">{item.name}</span>
                    <span className="text-[11px] font-extrabold text-[#F04491] sm:text-xs">{item.priceLabel}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* HỘP QUÀ SỌC HỒNG NƠ XANH 3D PHÍA DƯỚI */}
          <div className="hero-box-bob preserve-3d relative z-30 -mt-3 flex flex-col items-center sm:-mt-5">
            {/* Nắp hộp 3D mở xoay */}
            <div
              className="hero-lid relative z-20 h-11 w-64 rounded-2xl border-b-4 border-[#F8B8D0] shadow-xl sm:h-13 sm:w-80"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #F04491 0 18px, #F8B8D0 18px 34px)',
              }}
            >
              <div className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-[#18A83E] sm:w-12" />
              <div className="hero-ribbon-bow absolute -top-6 left-1/2 flex -translate-x-1/2 items-end gap-0.5">
                <span className="h-7 w-10 -rotate-20 rounded-full border-4 border-[#14532D] bg-[#18A83E] shadow-md" />
                <span className="h-7 w-10 rotate-20 rounded-full border-4 border-[#14532D] bg-[#22C55E] shadow-md" />
              </div>
            </div>

            {/* Thân hộp quà sọc hồng ruy-băng xanh */}
            <div
              className="relative -mt-2 flex h-32 w-60 items-center justify-center rounded-b-[28px] border-t-4 border-[#FFF8E9]/70 shadow-[0_24px_45px_rgba(25,2,10,0.65)] sm:h-36 sm:w-76"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #F04491 0 18px, #F8B8D0 18px 34px)',
              }}
            >
              <div className="absolute inset-y-0 left-1/2 w-10 -translate-x-1/2 bg-[#18A83E] shadow-inner sm:w-12" />
              <span className="starburst-badge hero-mini-deco absolute -top-5 -right-6 flex h-18 w-18 rotate-12 items-center justify-center bg-[#18A83E] p-1 text-center text-[10px] leading-tight font-black text-white shadow-lg sm:h-20 sm:w-20">
                CHỈ TỪ 18K
              </span>
              <span className="relative z-10 -rotate-2 rounded-full border-2 border-[#FFF8E9] bg-[#FFF8E9] px-4 py-1.5 font-display text-sm font-black text-[#590820] shadow-md sm:text-base">
                Mở vị ngon mỗi ngày
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sóng màu kem chuyển động mềm ở đáy Hero */}
      <div aria-hidden="true" className="pointer-events-none absolute right-0 -bottom-px left-0 z-20 overflow-hidden">
        <div className="animate-wave-slide flex w-[200%]">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="h-14 w-1/2 sm:h-20">
            <path d="M0,45 C240,105 480,-5 720,45 C960,95 1200,5 1440,45 L1440,100 L0,100 Z" fill="#FFF8E9" />
          </svg>
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="h-14 w-1/2 sm:h-20">
            <path d="M0,45 C240,105 480,-5 720,45 C960,95 1200,5 1440,45 L1440,100 L0,100 Z" fill="#FFF8E9" />
          </svg>
        </div>
      </div>
    </section>
  );
}

