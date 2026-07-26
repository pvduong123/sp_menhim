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
    <main className="main-content">
      <form className="panel" onSubmit={login} style={{ maxWidth: 440, margin: '10vh auto' }}>
        <p className="eyebrow">Shopee Management</p>
        <h1>Sign in</h1>
        <input className="search-input" name="email" type="email" placeholder="Email" required />
        <input className="search-input" name="password" type="password" placeholder="Password" minLength={8} required />
        {error && <p>{error}</p>}
        <button className="button button-primary">Login</button>
      </form>
    </main>
  );
}
