import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { SiteReviewModal } from './SiteReviewModal';
import { ThemeSwitcher } from './ThemeSwitcher';
import { WaveDivider } from './illustrations/OlipopIllustrations';

const CURRENT_YEAR = new Date().getFullYear();

export function SiteFooter() {
  const { user } = useAuth();
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const canRateSite = Boolean(user && user.role === 'USER');
  return (
    <div style={{ backgroundColor: 'var(--bg-cream)' }} className="pt-8 transition-colors duration-500">
      <div aria-hidden="true">
        <WaveDivider fill="#14433D" className="h-10 sm:h-14 md:h-16" />
      </div>

      <footer className="bg-[#14433D] px-4 pt-8 pb-10 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.2fr_0.9fr_1.3fr]">
          <div className="space-y-3">
            <Link
              to="/"
              className="font-display inline-block rounded-t-full border-2 border-b-0 border-white px-3 pt-0.5 text-2xl font-black tracking-tight text-white"
            >
              CULINOVA
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-white/80">
              Nền tảng gợi ý món ăn &amp; đồ uống thông minh theo ngân sách, đa tiền tệ PPP và lọc cứng dị ứng 100% ở tầng SQL.
            </p>
            {canRateSite && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FB923C] px-4 py-2 text-xs font-extrabold text-[#292524] shadow-sm transition hover:bg-[#FDBA74] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  ⭐ Đánh giá Culinova
                </button>
              </div>
            )}
            <p className="text-[11px] text-white/60">
              © {CURRENT_YEAR} Culinova • Cảnh báo y tế chỉ mang tính tham khảo.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-bold">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
                Khám phá
              </span>
              <Link to="/" className="text-white/85 transition hover:text-lime-pop">
                Trang chủ
              </Link>
              <Link to="/explore" className="text-white/85 transition hover:text-lime-pop">
                Khám phá thực đơn
              </Link>
              <Link to="/random" className="text-white/85 transition hover:text-lime-pop">
                Vòng quay Random
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
                Cá nhân
              </span>
              <Link to="/profile" className="text-white/85 transition hover:text-lime-pop">
                Hồ sơ sức khỏe
              </Link>
              <Link to="/contribute" className="text-white/85 transition hover:text-lime-pop">
                Đóng góp món
              </Link>
              <Link to="/ai-assistant" className="text-white/85 transition hover:text-lime-pop">
                Trợ lý AI bếp
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-[11px] font-extrabold tracking-wider text-lime-pop uppercase">
              Giao diện Sáng/Tối &amp; Chủ đề Ngày lễ
            </span>
            <ThemeSwitcher variant="panel" />
          </div>
        </div>
      </footer>

      <SiteReviewModal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} />
    </div>
  );
}
