import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { authApi, getHomeRouteForRole, toApiError, type AuthResponse } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { GoogleButton } from '../components/GoogleButton';

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const onGoogle = (r: AuthResponse) => {
    setSession(r);
    const target = getHomeRouteForRole(r.user.role);
    if (r.linked) {
      setNotice('Đã tự động liên kết Google với tài khoản Culinova có cùng email của bạn.');
      setTimeout(() => navigate(target, { replace: true }), 1800);
    } else {
      navigate(target, { replace: true });
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) return setError('Vui lòng nhập email.');
    if (!password) return setError('Vui lòng nhập mật khẩu.');
    setBusy(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });
      setSession(res);
      navigate(getHomeRouteForRole(res.user.role), { replace: true });
    } catch (err) {
      const ae = toApiError(err);
      if (ae.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify-otp', { state: { email: email.trim(), needResend: true } });
        return;
      }
      setError(ae.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      badge="JWT Authentication"
      title="Chào mừng trở lại!"
      subtitle="Đăng nhập để lưu hồ sơ sức khỏe, lọc dị ứng 100% và quản lý món yêu thích."
    >
      <GoogleButton onSuccess={onGoogle} onError={setError} />
      {notice && (
        <p className="mt-3 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-2.5 text-sm font-semibold text-health-safe">
          {notice}
        </p>
      )}
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="ban@gmail.com" />
        <Field label="Mật khẩu" type="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="••••••••" />
        {error && <ErrorBox message={error} />}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-forest py-3 text-sm font-extrabold text-white transition hover:bg-forest-deep disabled:opacity-60"
        >
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập ngay'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-sage">
        Chưa có tài khoản?{' '}
        <Link to="/register" className="font-extrabold text-crimson hover:underline">
          Đăng ký miễn phí
        </Link>
      </p>
    </AuthCard>
  );
}

// ---- Thành phần dùng chung cho các trang Auth (Olipop Style) ----
export function AuthCard({
  badge,
  title,
  subtitle,
  children,
}: {
  badge?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto mt-2 max-w-md rounded-[28px] border border-sand-border bg-white p-7 shadow-sm">
      {badge && (
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-lime-pop px-3.5 py-1 text-xs font-extrabold text-forest">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{badge}</span>
        </div>
      )}
      <h2 className="font-display text-3xl font-black tracking-tight text-forest">{title}</h2>
      {subtitle && <p className="mt-1.5 mb-6 text-sm leading-relaxed text-sage">{subtitle}</p>}
      {children}
    </div>
  );
}

export function Field(props: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm font-bold text-forest">
      {props.label}
      <input
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        onChange={(e) => props.onChange(e.target.value)}
        className="mt-1.5 w-full rounded-full border border-sand-border bg-cream px-4 py-2.5 text-sm font-medium text-forest placeholder:text-sage/60 outline-none transition focus:border-forest focus:bg-white focus:ring-4 focus:ring-pop-mint"
      />
    </label>
  );
}

export function Divider() {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-bold text-sage">
      <span className="h-px flex-1 bg-sand-border" />
      hoặc dùng email
      <span className="h-px flex-1 bg-sand-border" />
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-2xl border border-health-danger-border bg-health-danger-bg px-4 py-2.5 text-sm font-semibold text-health-danger">
      {message}
    </p>
  );
}
