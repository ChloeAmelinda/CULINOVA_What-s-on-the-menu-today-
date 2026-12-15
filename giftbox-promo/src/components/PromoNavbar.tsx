import { useState } from 'react';
import { Gift, Menu, Sparkles, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '#featured', label: 'Thực đơn nổi bật' },
  { href: '#giftbox', label: 'Mở hộp quà 3D' },
  { href: '#offers', label: 'Điểm nổi bật' },
  { href: '#gallery', label: 'Bộ sưu tập' },
];

export function PromoNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#590820]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <a
          href="#hero"
          className="font-display inline-flex items-center gap-2 text-xl font-black tracking-tight text-[#FFF8E9] sm:text-2xl"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F04491] text-white shadow-md">
            <Gift className="h-5 w-5" />
          </span>
          <span>
            CULINOVA <span className="text-[#F8B8D0]">GIFTBOX</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-xs font-extrabold text-[#FFF8E9]/90 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="#giftbox"
            className="hidden items-center gap-1.5 rounded-full bg-[#18A83E] px-4 py-2 text-xs font-extrabold text-white shadow-md transition hover:scale-105 hover:bg-[#15803D] sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5" /> Mở quà ngay
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Mở menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-[#FFF8E9] md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-1 border-t border-white/10 bg-[#3B0414] px-4 py-3 md:hidden">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-2 text-sm font-extrabold text-[#FFF8E9] hover:bg-white/10"
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

