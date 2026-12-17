import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Moon, Star, Sun } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useTheme, type ColorMode } from '../context/ThemeContext';
import { SiteReviewModal } from './SiteReviewModal';
import { WaveDivider } from './illustrations/OlipopIllustrations';

const CURRENT_YEAR = new Date().getFullYear();

const FOOTER_COLOR_MODES: { id: ColorMode; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Sáng', Icon: Sun },
  { id: 'dark', label: 'Tối', Icon: Moon },
  { id: 'system', label: 'Hệ thống', Icon: Monitor },
];

export function SiteFooter() {
  const { user } = useAuth();
  const { colorMode, setColorMode, resolvedColorMode, currentTheme } = useTheme();
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const canRateSite = Boolean(user && user.role === 'USER');
  const isDark = resolvedColorMode === 'dark';

  return (
    <div
      style={{ backgroundColor: 'var(--bg-cream)' }}
      className="relative z-10 pt-8 transition-colors duration-500"
    >
      {!isDark && (
        <div aria-hidden="true">
          <WaveDivider fill="var(--footer-bg)" className="h-10 sm:h-14 md:h-16" />
        </div>
      )}

      <footer
        className="px-4 pt-9 pb-11 text-white transition-colors duration-300"
        style={{
          backgroundColor: 'var(--footer-bg)',
          borderTop: isDark ? '1px solid var(--footer-border)' : undefined,
        }}
      >
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.25fr_1fr_0.95fr]">
          <div className="space-y-3">
            <Link
              to="/"
              className="font-display inline-block rounded-t-full border-2 border-b-0 border-white px-3 pt-0.5 text-2xl font-black text-white transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            >
              CULINOVA
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-white/78">
              Nền tảng gợi ý món ăn &amp; đồ uống thông minh theo ngân sách, đa tiền tệ PPP và lọc an toàn theo hồ sơ dị ứng.
            </p>
            {canRateSite && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#FB923C] px-4 text-xs font-extrabold text-[#292524] shadow-sm transition hover:bg-[#FDBA74] focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                >
                  <Star className="h-3.5 w-3.5 fill-current" strokeWidth={2.2} aria-hidden="true" />
                  Đánh giá Culinova
                </button>
              </div>
            )}
            <p className="text-[11px] text-white/55">
              © {CURRENT_YEAR} Culinova • Cảnh báo y tế chỉ mang tính tham khảo.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs font-bold">
            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
                Khám phá
              </span>
              <Link
                to="/"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Trang chủ
              </Link>
              <Link
                to="/explore"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Khám phá thực đơn
              </Link>
              <Link
                to="/random"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Vòng quay Random
              </Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
                Cá nhân
              </span>
              <Link
                to="/health-profile"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Hồ sơ sức khỏe
              </Link>
              <Link
                to="/contribute"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Đóng góp món
              </Link>
              <Link
                to="/ai-assistant"
                className="w-fit rounded text-white/82 transition hover:text-lime-pop focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
              >
                Trợ lý AI bếp
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <span className="block text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
              Hiển thị nhanh
            </span>
            <div
              role="group"
              aria-label="Chuyển nhanh chế độ Sáng Tối"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/6 p-1"
            >
              {FOOTER_COLOR_MODES.map(({ id, label, Icon }) => {
                const active = colorMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setColorMode(id)}
                    aria-pressed={active}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-extrabold transition focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none ${
                      active
                        ? 'bg-lime-pop text-[#14433D] shadow-xs'
                        : 'text-white/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed text-white/60">
              Chủ đề đang dùng:{' '}
              <span className="font-bold text-white/85">
                {currentTheme.emoji ? `${currentTheme.emoji} ` : ''}
                {currentTheme.shortLabel}
              </span>
              . Đổi bảng màu &amp; chủ đề lễ hội ở góc trên thanh điều hướng.
            </p>
          </div>
        </div>
      </footer>

      <SiteReviewModal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} />
    </div>
  );
}
