import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { Gift, Sparkles, Star } from 'lucide-react';
import { PROMO_OFFERS } from '../data/promoData';

gsap.registerPlugin(ScrollTrigger);

export function PromoOffersSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.offer-card',
        { y: 50, opacity: 0, rotate: -2 },
        {
          y: 0,
          opacity: 1,
          rotate: 0,
          duration: 0.7,
          stagger: 0.14,
          ease: 'back.out(1.4)',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        },
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section id="offers" ref={sectionRef} className="relative overflow-hidden bg-[#F8B8D0] py-20 text-[#590820]">
      {/* Sao xoay trang trí nền */}
      <Star
        aria-hidden="true"
        className="animate-spin-slow pointer-events-none absolute top-10 right-12 h-14 w-14 text-[#FFF8E9]/70 fill-[#FFF8E9]/50"
      />
      <Star
        aria-hidden="true"
        className="animate-spin-slow pointer-events-none absolute bottom-10 left-10 h-12 w-12 text-[#18A83E]/40 fill-[#18A83E]/30"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#590820] px-4 py-1 text-xs font-extrabold text-[#FFF8E9]">
            <Sparkles className="h-3.5 w-3.5 text-[#A6EC62]" /> Điểm nổi bật ưu đãi
          </span>
          <h2 className="font-display mt-3 text-3xl font-black text-[#590820] sm:text-5xl">
            Ngon trọn vị – Giá minh bạch
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PROMO_OFFERS.map((offer) => {
            const cardStyle =
              offer.tone === 'pink'
                ? 'bg-[#F04491] text-white border-[#FFF8E9]/40'
                : offer.tone === 'green'
                  ? 'bg-[#18A83E] text-white border-[#FFF8E9]/40'
                  : 'bg-[#FFF8E9] text-[#590820] border-[#F04491]/40';

            const badgeBg =
              offer.tone === 'green'
                ? 'bg-[#F04491] text-white'
                : 'bg-[#18A83E] text-white';

            return (
              <motion.div
                key={offer.id}
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                className={`offer-card relative flex flex-col justify-between rounded-[32px] border-2 p-7 shadow-[0_18px_36px_rgba(89,8,32,0.18)] ${cardStyle}`}
              >
                <span
                  className={`starburst-badge absolute -top-5 -right-4 flex h-16 w-16 rotate-12 items-center justify-center p-1 text-center text-[10px] leading-tight font-black shadow-lg ${badgeBg}`}
                >
                  {offer.badge}
                </span>

                <div>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 shadow-inner">
                    <Gift className="h-6 w-6 animate-bounce" />
                  </span>
                  <h3 className="font-display mt-4 text-2xl font-black">{offer.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed opacity-90">{offer.description}</p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-current/20 pt-4">
                  <span className="font-display rounded-full bg-white/95 px-4 py-1.5 text-sm font-black text-[#590820] shadow-sm">
                    {offer.priceHighlight}
                  </span>
                  <Star className="animate-spin-slow h-5 w-5 opacity-80" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

