import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, toApiError, type AuthResponse } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { GoogleButton } from '../components/GoogleButton';
import { AuthCard, Divider, ErrorBox, Field } from './LoginPage';

export function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onGoogle = (r: AuthResponse) => {
    setSession(r);
    navigate('/');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) return setError('Vui lòng nhập họ tên.');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Vui lòng nhập địa chỉ email hợp lệ.');
    }
    if (password.length < 8) return setError('Mật khẩu phải có ít nhất 8 ký tự.');
    if (password !== confirm) return setError('Mật khẩu xác nhận không khớp.');
    setBusy(true);
    try {
      const sent = await authApi.register({ fullName: fullName.trim(), email: email.trim(), password });
      navigate('/verify-otp', { state: { email: sent.email, sent } });
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard
      badge="Xác thực Email OTP 6 số"
      title="Tạo tài khoản mới"
      subtitle="Đăng ký nhanh bằng Google hoặc email kèm mã OTP 6 chữ số (hiệu lực 5 phút, tối đa 5 lần/ngày)."
    >
      <GoogleButton onSuccess={onGoogle} onError={setError} />
      <Divider />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Họ và tên" value={fullName} onChange={setFullName} autoComplete="name" placeholder="Nguyễn Minh Anh" />
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="ban@gmail.com" />
        <Field label="Mật khẩu (từ 8 ký tự)" type="password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="••••••••" />
        <Field label="Xác nhận mật khẩu" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="••••••••" />
        {error && <ErrorBox message={error} />}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-crimson py-3 text-sm font-extrabold text-white transition hover:bg-crimson-deep disabled:opacity-60"
        >
          {busy ? 'Đang gửi mã OTP…' : 'Đăng ký & nhận mã OTP'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-sage">
        Đã có tài khoản?{' '}
        <Link to="/login" className="font-extrabold text-forest hover:underline">
          Đăng nhập
        </Link>
      </p>
    </AuthCard>
  );
}
