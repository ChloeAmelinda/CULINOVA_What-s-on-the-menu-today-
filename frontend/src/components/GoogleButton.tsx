import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID_ENV, authApi, toApiError, type AuthResponse } from '../api/client';

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleAccounts {
  id: {
    initialize: (cfg: { client_id: string; callback: (r: GoogleCredentialResponse) => void }) => void;
    renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
  };
}

declare global {
  interface Window {
    google?: { accounts: GoogleAccounts };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';

function loadGsi(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GSI_SRC}"]`);
    const s = existing ?? document.createElement('script');
    s.addEventListener('load', () => resolve());
    s.addEventListener('error', () => reject(new Error('Không tải được Google Sign-In')));
    if (!existing) {
      s.src = GSI_SRC;
      s.async = true;
      document.head.appendChild(s);
    }
  });
}

interface Props {
  onSuccess: (r: AuthResponse) => void;
  onError: (message: string) => void;
}

/** Nút "Tiếp tục với Google" (Olipop Style). Nếu chưa có GOOGLE_CLIENT_ID thì hiển thị trạng thái chờ cấu hình. */
export function GoogleButton({ onSuccess, onError }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'disabled'>('loading');
  const cb = useRef({ onSuccess, onError });
  cb.current = { onSuccess, onError };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let clientId = GOOGLE_CLIENT_ID_ENV;
        if (!clientId) {
          const cfg = await authApi.googleConfig();
          if (!cfg.enabled || !cfg.clientId) return !cancelled && setState('disabled');
          clientId = cfg.clientId;
        }
        await loadGsi();
        if (cancelled || !holder.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (resp) => {
            try {
              cb.current.onSuccess(await authApi.google(resp.credential));
            } catch (e) {
              cb.current.onError(toApiError(e).message);
            }
          },
        });
        window.google.accounts.id.renderButton(holder.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 340,
        });
        setState('ready');
      } catch {
        if (!cancelled) setState('disabled');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div ref={holder} className={state === 'ready' ? 'flex justify-center' : 'hidden'} />
      {state !== 'ready' && (
        <>
          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-full border-2 border-sand-border bg-cream py-3 text-sm font-extrabold text-sage opacity-75"
          >
            <GoogleLogo />
            {state === 'loading' ? 'Đang tải Google Sign-In…' : 'Tiếp tục với Google (chưa cấu hình Client ID)'}
          </button>
          {state === 'disabled' && (
            <p className="mt-2 rounded-xl bg-pop-butter/50 px-3 py-2 text-center text-xs font-medium text-forest">
              Để bật đăng nhập/đăng ký bằng Gmail, cần đặt biến môi trường <code className="font-bold">GOOGLE_CLIENT_ID</code> ở Backend.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}
