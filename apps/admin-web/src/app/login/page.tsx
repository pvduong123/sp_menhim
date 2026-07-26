'use client';

import { FormEvent, useState } from 'react';
import { api, saveSession } from '../../lib/api';

export default function LoginPage() {
  const [error, setError] = useState('');

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const result = await api<{ accessToken: string; refreshToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      saveSession(result.accessToken, result.refreshToken);
      window.location.href = '/';
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  return (
    <main className="login-page">
      <section className="login-window" aria-label="Shopee Management sign in">
        <div className="login-window-bar" aria-hidden="true">
          <span /><span /><span />
        </div>
        <div className="login-window-content">
          <div className="login-brand">
            <div className="login-logo" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <path d="M12 17h24l2 24H10l2-24Z" />
                <path d="M17 18v-3a7 7 0 0 1 14 0v3" />
                <path d="M29 25c-1.3-1.2-3-1.8-5-1.8-2.4 0-4 1-4 2.5 0 3.8 9 1.3 9 6 0 2.1-2 3.6-5.2 3.6-2.2 0-4.2-.7-5.7-2" />
              </svg>
            </div>
            <div>
              <p>Shopee Management</p>
              <h1>Welcome back</h1>
              <span>Sign in to continue to the admin console.</span>
            </div>
          </div>

          <form className="login-form" onSubmit={login}>
            <label>
              <span>Email address</span>
              <input name="email" type="email" placeholder="admin@example.com" autoComplete="email" required />
            </label>
            <label>
              <span>Password</span>
              <input name="password" type="password" placeholder="Enter your password" autoComplete="current-password" minLength={8} required />
            </label>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button className="login-submit">Sign in</button>
          </form>
        </div>
      </section>
      <p className="login-footer">Shopee Management · Internal administration</p>
    </main>
  );
}
