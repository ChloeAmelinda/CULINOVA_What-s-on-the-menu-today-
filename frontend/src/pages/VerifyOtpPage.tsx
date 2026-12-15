import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Clock, KeyRound, MailCheck, RefreshCw } from 'lucide-react';
import { authApi, getHomeRouteForRole, toApiError, type OtpSentResponse } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { OtpInput } from '../components/OtpInput';
import { AuthCard, ErrorBox } from './LoginPage';

interface NavState {
  email?: string;
  sent?: OtpSentResponse;
  needResend?: boolean;
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function VerifyOtpPage() {
  const state = (useLocation().state ?? {}) as NavState;
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const email = state.email;

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState(state.sent?.message ?? '');
  const [devOtp, setDevOtp] = useState<string | null>(state.sent?.devOtp ?? null);
  const [busy, setBusy] = useState(false);
  const [expiresIn, setExpiresIn] = useState(state.sent?.expiresInSeconds ?? 0);
  const [cooldown, setCooldown] = useState(state.sent?.resendAfterSeconds ?? 0);
  const [remaining, setRemaining] = useState<number | null>(state.sent?.remainingToday ?? null);
  const dailyLimit = state.sent?.dailyLimit ?? 5;

  useEffect(() => {
    const t = setInterval(() => {
      setExpiresIn((v) => Math.max(0, v - 1));
      setCooldown((v) => Math.max(0, v - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  if (!email) return <Navigate to="/register" replace />;

  const verify = async () => {
    setError('');
    if (otp.length !== 6) return setError('Vui lòng nhập đủ 6 chữ số.');
    setBusy(true);
    try {
      const res = await authApi.verifyOtp({ email, otp });
      setSession(res);
      navigate(getHomeRouteForRole(res.user.role), { replace: true });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    setBusy(true);
    try {
      const r = await authApi.resendOtp({ email });
      setInfo(r.message);
      setDevOtp(r.devOtp ?? null);
      setOtp('');
      setExpiresIn(r.expiresInSeconds);
      setCooldown(r.resendAfterSeconds);
      setRemaining(r.remainingToday);
    } catch (err) {
      const ae = toApiError(err);
      setError(ae.message);
      if (ae.retryAfterSeconds) setCooldown(ae.retryAfterSeconds);
      if (ae.remainingToday !== undefined) setRemaining(ae.remainingToday);
    } finally {
      setBusy(false);
    }
  };

  const limitReached = remaining === 0;

  return (
    <AuthCard
      badge="Bước cuối • Xác thực OTP"
      title="Nhập mã 6 chữ số"
      subtitle={`Email xác thực: ${email}`}
    >
      <div className="space-y-4">
        <OtpInput value={otp} onChange={setOtp} disabled={busy} />

        {/* Chế độ DEV khi chưa cấu hình SMTP: hiển thị mã OTP trực tiếp để test ngay */}
        {devOtp && (
          <div className="rounded-2xl border border-health-warn-border bg-health-warn-bg p-4 text-sm text-health-warn">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold">
                <KeyRound className="h-4 w-4" /> Mã OTP (chế độ DEV):
              </span>
              <span className="font-display text-2xl font-black tracking-widest text-forest">{devOtp}</span>
            </div>
            <p className="mt-1 text-xs">
              Chưa cấu hình Gmail SMTP nên mã hiển thị tại đây để bạn test. Khi gắn SMTP thật, mã sẽ gửi thẳng vào hộp thư.
            </p>
            <button
              type="button"
              onClick={() => setOtp(devOtp)}
              className="mt-2.5 rounded-full bg-forest px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-forest-deep"
            >
              Điền nhanh mã {devOtp}
            </button>
          </div>
        )}

        {info && !error && !devOtp && (
          <p className="flex items-center gap-2 rounded-2xl border border-health-safe-border bg-health-safe-bg px-4 py-2.5 text-sm font-semibold text-health-safe">
            <MailCheck className="h-4 w-4 shrink-0" />
            <span>{info}</span>
          </p>
        )}

        {state.needResend && !info && !devOtp && (
          <p className="rounded-2xl border border-health-warn-border bg-health-warn-bg px-4 py-2.5 text-sm font-semibold text-health-warn">
            Tài khoản chưa xác thực email. Bấm &ldquo;Gửi lại mã OTP&rdquo; để nhận mã mới.
          </p>
        )}

        {error && <ErrorBox message={error} />}

        <div className="flex items-center justify-between rounded-2xl border border-sand-border bg-cream px-4 py-2.5 text-xs font-semibold text-sage">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-forest" />
            {expiresIn > 0 ? (
              <>
                Hiệu lực còn <strong className="text-forest">{fmt(expiresIn)}</strong>
              </>
            ) : (
              'Mã đã hết hạn — hãy gửi lại mã mới'
            )}
          </span>
          {remaining !== null && (
            <span className="rounded-full bg-white px-2.5 py-0.5 font-extrabold text-forest border border-sand-border">
              Còn {remaining}/{dailyLimit} lượt
            </span>
          )}
        </div>

        <button
          onClick={verify}
          disabled={busy || otp.length !== 6}
          className="w-full rounded-full bg-forest py-3 text-sm font-extrabold text-white transition hover:bg-forest-deep disabled:opacity-50"
        >
          {busy ? 'Đang xác thực…' : 'Xác nhận & Đăng nhập'}
        </button>

        <button
          onClick={resend}
          disabled={busy || cooldown > 0 || limitReached}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-forest bg-white py-2.5 text-sm font-extrabold text-forest transition hover:bg-pop-mint disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          {limitReached
            ? 'Đã hết 5 lượt gửi hôm nay'
            : cooldown > 0
              ? `Gửi lại mã sau ${cooldown}s`
              : 'Gửi lại mã OTP'}
        </button>
      </div>
    </AuthCard>
  );
}
