import { useState } from 'react';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ChevronDown, HeartPulse, LogOut, Menu, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { CurrencyCode } from './types/culinova';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { RandomWheelPage } from './pages/RandomWheelPage';
import { DishDetailPage } from './pages/DishDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { ContributePage } from './pages/ContributePage';
import { AdminModerationPage } from './pages/AdminModerationPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyOtpPage } from './pages/VerifyOtpPage';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { CurrencyProvider, useCurrency } from './context/CurrencyContext';
import { HealthProfileProvider, useHealthProfile } from './context/HealthProfileContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { FloatingAiButton } from './components/FloatingAiButton';
import { HolidayBackground } from './components/HolidayBackground';
import { SiteFooter } from './components/SiteFooter';
import { ConfirmDialog } from './components/ConfirmDialog';

function Logo() {
  return (
    <Link
      to="/"
      className="font-display inline-flex items-center rounded-lg text-xl font-black text-forest transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none md:text-2xl"
      aria-label="Culinova Trang chủ"
    >
      <span className="inline-block rounded-t-full border-[2.5px] border-b-0 border-forest px-3 pt-0.5 leading-tight">
        CULINOVA
      </span>
    </Link>
  );
}

function CurrencyPill({ className = '' }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div className={`relative inline-flex items-center ${className}`.trim()}>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
        aria-label="Chọn mệnh giá tiền tệ"
        className="h-10 cursor-pointer appearance-none rounded-full border border-sand-border bg-white pr-8 pl-3.5 text-xs font-extrabold text-forest transition hover:border-forest focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
      >
        <option value="VND">VNĐ ₫</option>
        <option value="USD">USD $</option>
        <option value="JPY">JPY ¥</option>
        <option value="KRW">KRW ₩</option>
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-sage"
      />
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  if (!user) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          to="/login"
          className="inline-flex h-10 items-center rounded-full border border-forest/40 px-3.5 text-xs font-extrabold text-forest transition hover:bg-forest hover:text-white focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
        >
          Đăng nhập
        </Link>
        <Link
          to="/register"
          className="hidden h-10 items-center rounded-full px-4 text-xs font-extrabold text-white transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none sm:inline-flex"
          style={{ backgroundColor: 'var(--hero-left)' }}
        >
          Đăng ký
        </Link>
      </div>
    );
  }

  const initial = (user.fullName || user.email || 'U').trim().charAt(0).toUpperCase();
  return (
    <>
      <div className="flex items-center gap-1.5">
        <Link
          to="/profile"
          title={`Tài khoản: ${user.fullName}`}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-sand-border bg-white py-1 pr-3 pl-1.5 text-xs font-extrabold text-forest transition hover:border-forest focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.fullName} className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest text-[11px] font-black text-white">
              {initial}
            </span>
          )}
          <span className="hidden max-w-[96px] truncate xl:inline">{user.fullName}</span>
        </Link>
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-sand-border bg-white text-forest transition hover:border-forest hover:bg-forest hover:text-white focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Đăng xuất khỏi Culinova?"
        description="Phiên đăng nhập hiện tại của bạn sẽ kết thúc. Bạn vẫn có thể tiếp tục khám phá hoặc đăng nhập lại bất cứ lúc nào."
        confirmLabel="Đăng xuất"
        cancelLabel="Ở lại"
        variant="danger"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </>
  );
}

function NavTab({
  to,
  end = false,
  onClick,
  children,
}: {
  to: string;
  end?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        `relative inline-flex h-10 items-center rounded-full px-3.5 text-xs font-extrabold transition-colors focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none sm:text-sm ${
          isActive ? 'text-white' : 'text-forest hover:bg-forest/10'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="header-nav-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="absolute inset-0 rounded-full bg-forest"
            />
          )}
          <span className="relative z-10">{children}</span>
        </>
      )}
    </NavLink>
  );
}

function PageContent() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <main
      className={
        isHome
          ? 'relative z-10 w-full flex-1'
          : 'relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8'
      }
    >
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/random" element={<RandomWheelPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/health-profile" element={<ProfilePage focusHealth />} />
          <Route path="/dishes/:id" element={<DishDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
          <Route path="/contribute" element={<ContributePage />} />
          <Route path="/ai-assistant" element={<AiAssistantPage />} />
          <Route path="/admin" element={<AdminModerationPage />} />
          <Route path="/admin/dashboard" element={<AdminModerationPage />} />
          <Route path="/admin/moderation" element={<AdminModerationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </main>
  );
}

function AppShell() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const { user } = useAuth();
  const { activeCount } = useHealthProfile();
  const { currentTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Tách biệt hoàn toàn giao diện ADMIN khỏi Guest/User: không Navbar người dùng, không AI, không HolidayBackground, không Footer công khai
  if (user?.role === 'ADMIN') {
    return (
      <Routes>
        <Route path="/admin/dashboard" element={<AdminModerationPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/moderation" element={<AdminModerationPage />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    );
  }

  return (
    <div
      className="relative flex min-h-screen flex-col text-forest transition-colors duration-500"
      style={{ backgroundColor: 'var(--bg-cream)' }}
    >
      {/* Hiệu ứng nền & hạt rơi nhẹ theo ngày lễ (nằm lớp z-0 dưới nội dung chính, bỏ qua /admin/*) */}
      {!isAdminRoute && <HolidayBackground />}

      {/* Dải thông báo thanh lịch trên cả Light & Dark Mode */}
      <div
        className="relative z-20 px-4 py-1.5 text-center text-[11px] font-extrabold tracking-wide transition-colors duration-300"
        style={{
          backgroundColor: 'var(--announcement-surface)',
          color: 'var(--announcement-ink)',
          borderBottom: '1px solid var(--announcement-border)',
        }}
      >
        {currentTheme.emoji ? `${currentTheme.emoji} ${currentTheme.label} • ` : ''}
        Gợi ý món ngon hợp túi tiền • Lọc dị ứng an toàn • 40+ món Việt–Á–Âu &amp; Đồ uống
      </div>

      {/* Navbar Olipop gọn 3 cột: Trái Link • Giữa Logo • Phải Công cụ */}
      <header
        className="sticky top-0 z-30 border-b border-sand-border backdrop-blur-md transition-colors duration-300"
        style={{ backgroundColor: 'color-mix(in srgb, var(--bg-cream) 92%, transparent)' }}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5">
          {/* Cột trái: Menu gọn trên Desktop, Nút hamburger trên Mobile */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-sand-border bg-white text-forest transition hover:border-forest focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Điều hướng chính">
              <NavTab to="/" end>Trang chủ</NavTab>
              <NavTab to="/explore">Khám phá</NavTab>
              <NavTab to="/random">Vòng quay</NavTab>
              <NavTab to="/contribute">Đóng góp</NavTab>
            </nav>
          </div>

          {/* Cột giữa: Logo vòm CULINOVA kiểu Olipop */}
          <div className="flex justify-center">
            <Logo />
          </div>

          {/* Cột phải: Tiền tệ + Giao diện/Lễ hội + Hồ sơ sức khỏe (/health-profile) + Tài khoản (/profile) */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <CurrencyPill className="hidden sm:inline-flex" />

            <ThemeSwitcher variant="popover" />

            <Link
              to="/health-profile"
              title="Hồ sơ sức khỏe & dị ứng"
              aria-label={
                activeCount > 0
                  ? `Hồ sơ sức khỏe và dị ứng (${activeCount} mục đang lọc)`
                  : 'Hồ sơ sức khỏe và dị ứng'
              }
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sand-border bg-white text-forest transition hover:border-forest focus-visible:ring-2 focus-visible:ring-forest/50 focus-visible:outline-none"
            >
              <HeartPulse className={`h-4 w-4 ${activeCount > 0 ? 'text-crimson' : ''}`} />
              {activeCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-crimson px-1 text-[10px] font-black text-white shadow-xs">
                  {activeCount}
                </span>
              )}
            </Link>

            <div className="hidden md:block">
              <UserMenu />
            </div>
          </div>
        </div>

        {/* Menu Mobile gọn khi bấm Hamburger */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3 border-t border-sand-border px-4 py-3 lg:hidden"
            >
              <nav className="flex flex-wrap gap-1.5" aria-label="Điều hướng di động">
                <NavTab to="/" end onClick={() => setMobileMenuOpen(false)}>Trang chủ</NavTab>
                <NavTab to="/explore" onClick={() => setMobileMenuOpen(false)}>Khám phá</NavTab>
                <NavTab to="/random" onClick={() => setMobileMenuOpen(false)}>Vòng quay</NavTab>
                <NavTab to="/contribute" onClick={() => setMobileMenuOpen(false)}>Đóng góp</NavTab>
                <NavTab to="/health-profile" onClick={() => setMobileMenuOpen(false)}>Sức khỏe</NavTab>
              </nav>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand-border pt-2.5">
                <CurrencyPill />
                <UserMenu />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <PageContent />

      {/* Nút Trợ lý AI tròn nổi duy nhất ở góc dưới bên phải (ẩn khi đang ở trang toàn màn hình AI) */}
      {location.pathname !== '/ai-assistant' && <FloatingAiButton />}

      {/* Footer dùng chung cho tất cả các trang */}
      <SiteFooter />
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: [0, 0, 0.2, 1], duration: 0.3 }}>
      <AuthProvider>
        <ThemeProvider>
          <CurrencyProvider>
            <HealthProfileProvider>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </HealthProfileProvider>
          </CurrencyProvider>
        </ThemeProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
