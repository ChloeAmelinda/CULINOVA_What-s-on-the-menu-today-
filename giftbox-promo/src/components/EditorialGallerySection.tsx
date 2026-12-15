import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Expand, Sparkles, X } from 'lucide-react';
import { FEATURED_PRODUCTS } from '../data/promoData';

export function EditorialGallerySection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % FEATURED_PRODUCTS.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + FEATURED_PRODUCTS.length) % FEATURED_PRODUCTS.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex]);

  const currentItem = activeIndex !== null ? FEATURED_PRODUCTS[activeIndex] : null;

  return (
    <section id="gallery" className="bg-[#FFF8E9] py-20 text-[#14433D]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8B8D0] px-4 py-1 text-xs font-extrabold text-[#590820]">
              <Sparkles className="h-3.5 w-3.5 text-[#18A83E]" /> Bộ sưu tập ẩm thực
            </span>
            <h2 className="font-display mt-2 text-3xl font-black text-[#590820] sm:text-5xl">
              Góc nhìn cận cảnh đầy hấp dẫn
            </h2>
          </div>
          <p className="max-w-sm text-sm text-[#4A635E]">
            Nhấn vào bất kỳ khung ảnh nào để phóng to Lightbox và duyệt nhanh bằng phím mũi tên.
          </p>
        </div>

        {/* Lưới bất đối xứng kiểu tạp chí (Asymmetric Editorial Grid) */}
        <div className="mt-10 grid auto-rows-[210px] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_PRODUCTS.slice(0, 7).map((item, idx) => {
            const spanClass =
              idx === 0
                ? 'sm:col-span-2 sm:row-span-2'
                : idx === 1
                  ? 'sm:row-span-2'
                  : idx === 4
                    ? 'lg:col-span-2'
                    : '';

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                whileHover={{ y: -6, scale: 1.015 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={`group relative overflow-hidden rounded-[28px] border-2 border-[#F8B8D0] bg-white text-left shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#590820] ${spanClass}`}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#590820]/85 via-[#590820]/15 to-transparent opacity-85 transition group-hover:opacity-95" />
                <span className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#590820] opacity-0 shadow-md transition group-hover:opacity-100">
                  <Expand className="h-4 w-4" />
                </span>
                <div className="absolute right-4 bottom-4 left-4 text-[#FFF8E9]">
                  <span className="rounded-full bg-[#18A83E] px-2.5 py-0.5 text-[10px] font-black uppercase">
                    {item.priceLabel}
                  </span>
                  <h3 className="font-display mt-1 text-lg font-black sm:text-xl">{item.name}</h3>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Lightbox xem ảnh lớn */}
      <AnimatePresence>
        {currentItem && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#3B0414]/90 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label={currentItem.name}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-3xl flex-col overflow-hidden rounded-[32px] border-2 border-[#F8B8D0] bg-[#FFF8E9] shadow-2xl sm:flex-row"
            >
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Đóng Lightbox"
                className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[#590820] text-[#FFF8E9] shadow-md hover:bg-[#F04491]"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative h-72 w-full bg-white sm:h-auto sm:w-1/2">
                <img
                  src={currentItem.image}
                  alt={currentItem.name}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-6 text-[#14433D]">
                <div>
                  <span className="rounded-full bg-[#18A83E] px-3 py-1 text-xs font-black text-white">
                    {currentItem.badge}
                  </span>
                  <h3 className="font-display mt-3 text-3xl font-black text-[#590820]">
                    {currentItem.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A635E]">
                    {currentItem.shortDesc}
                  </p>
                  <p className="font-display mt-4 text-3xl font-black text-[#F04491]">
                    {currentItem.priceLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[#F8B8D0] pt-4">
                  <span className="text-xs font-extrabold text-[#4A635E]">
                    {activeIndex + 1} / {FEATURED_PRODUCTS.length}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (activeIndex - 1 + FEATURED_PRODUCTS.length) % FEATURED_PRODUCTS.length,
                        )
                      }
                      aria-label="Ảnh trước"
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#590820] text-[#590820] hover:bg-[#590820] hover:text-white"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((activeIndex + 1) % FEATURED_PRODUCTS.length)}
                      aria-label="Ảnh tiếp theo"
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#590820] text-[#590820] hover:bg-[#590820] hover:text-white"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

