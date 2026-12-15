import { useEffect, useRef, useState, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Sparkles } from 'lucide-react';
import { FEATURED_PRODUCTS, type PromoProduct } from '../data/promoData';

gsap.registerPlugin(ScrollTrigger);

function TiltProductCard({ product, index }: { product: PromoProduct; index: number }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hover: false });

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 14, ry: px * 16, hover: true });
  };

  return (
    <div
      className="featured-card perspective-1200"
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, hover: false })}
    >
      <div
        className="preserve-3d group relative flex h-full flex-col overflow-hidden rounded-[30px] border-2 border-[#F8B8D0] bg-white p-4 shadow-[0_14px_30px_rgba(89,8,32,0.09)] transition-all duration-200 hover:border-[#F04491] hover:shadow-[0_24px_48px_rgba(89,8,32,0.18)]"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.hover ? 1.03 : 1})`,
        }}
      >
        {/* Nhãn khuyến mãi răng cưa xanh */}
        <span className="starburst-badge absolute top-4 right-4 z-20 flex h-15 w-15 rotate-12 items-center justify-center bg-[#18A83E] p-1 text-center text-[10px] leading-tight font-black text-white shadow-md transition-transform duration-300 group-hover:rotate-0">
          {product.badge}
        </span>

        {/* Khung ảnh món ăn nổi & xoay nhẹ khi hover */}
        <div
          className="relative flex h-56 items-center justify-center overflow-hidden rounded-[22px] p-3"
          style={{ backgroundColor: '#FFF8E9' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full opacity-45 blur-xl transition-transform duration-500 group-hover:scale-125"
            style={{ backgroundColor: product.accentBg }}
          />
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className={`relative z-10 h-44 w-44 rounded-3xl object-cover shadow-[0_16px_28px_rgba(89,8,32,0.18)] transition-transform duration-500 group-hover:scale-108 group-hover:rotate-3 ${
              index % 2 === 0 ? 'animate-float-slow' : 'animate-float-reverse'
            }`}
          />
        </div>

        {/* Nội dung tên, mô tả, giá gốc */}
        <div className="mt-4 flex flex-1 flex-col justify-between gap-3 px-1">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F8B8D0]/45 px-2.5 py-0.5 text-[11px] font-extrabold text-[#590820]">
              {product.category === 'FOOD' ? '🍽️ Món ăn' : '🧋 Đồ uống'}
            </span>
            <h3 className="font-display mt-1.5 text-xl font-black text-[#14433D]">
              {product.name}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#4A635E]">{product.shortDesc}</p>
          </div>

          <div className="flex items-center justify-between border-t border-[#F8B8D0]/50 pt-3">
            <span className="font-display text-xl font-black text-[#F04491]">
              {product.priceLabel}
            </span>
            <a
              href="#giftbox"
              className="rounded-full bg-[#590820] px-4 py-1.5 text-xs font-extrabold text-[#FFF8E9] transition hover:bg-[#18A83E]"
            >
              Mở quà ngay
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FeaturedProductsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<'ALL' | 'FOOD' | 'DRINK'>('ALL');

  const items =
    filter === 'ALL'
      ? FEATURED_PRODUCTS
      : FEATURED_PRODUCTS.filter((p) => p.category === filter);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.featured-card',
        { y: 55, opacity: 0, scale: 0.94 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 78%',
            once: true,
          },
        },
      );

      gsap.to('.featured-parallax-orb', {
        y: -55,
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.2,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [filter]);

  return (
    <section
      id="featured"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#FFF8E9] py-20 text-[#14433D]"
    >
      {/* Khối nền trang trí di chuyển parallax khác tốc độ */}
      <div
        aria-hidden="true"
        className="featured-parallax-orb pointer-events-none absolute top-16 -left-16 h-56 w-56 rounded-full bg-[#F8B8D0]/45 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="featured-parallax-orb pointer-events-none absolute right-0 bottom-12 h-64 w-64 rounded-full bg-[#18A83E]/15 blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8B8D0] px-4 py-1 text-xs font-extrabold text-[#590820]">
            <Sparkles className="h-3.5 w-3.5 text-[#18A83E]" /> Thực đơn nổi bật
          </span>
          <h2 className="font-display mt-3 text-3xl font-black text-[#590820] sm:text-5xl">
            Món ngon &amp; Thức uống chuẩn vị
          </h2>
          <p className="mt-2 max-w-xl text-sm text-[#4A635E] sm:text-base">
            Di chuột lên từng thẻ để cảm nhận hiệu ứng nghiêng 3D nổi bật cùng mức giá minh bạch.
          </p>

          <div className="mt-6 inline-flex rounded-full border-2 border-[#F8B8D0] bg-white p-1 shadow-xs">
            {[
              { id: 'ALL' as const, label: 'Tất cả (9)' },
              { id: 'FOOD' as const, label: '🍽️ Món ăn' },
              { id: 'DRINK' as const, label: '🧋 Đồ uống' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`rounded-full px-5 py-2 text-xs font-extrabold transition ${
                  filter === t.id
                    ? 'bg-[#590820] text-[#FFF8E9] shadow-sm'
                    : 'text-[#590820] hover:bg-[#FFF8E9]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((product, idx) => (
            <TiltProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

