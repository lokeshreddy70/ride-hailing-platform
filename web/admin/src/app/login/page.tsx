'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthToken } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@nexora.com');
  const [password, setPassword] = useState('SecurePass123!');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://nexora-ride-service.vercel.app/api'}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setAuthToken(data.token);
      router.push('/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to log in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#050c19] via-[#061430] to-[#02040d] px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-4xl rounded-[2rem] border border-white/10 bg-[#081426]/95 p-10 shadow-panel glass-panel">
        <div className="mb-10 grid gap-6 lg:grid-cols-[1.3fr_0.9fr] lg:items-center">
          <div>
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Admin access</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Secure login for the NEXORA command center.</h1>
            <p className="mt-4 text-slate-300">Sign in to monitor rides, manage drivers, and run the mobility platform with real-time intelligence.</p>
          </div>
          <div className="rounded-[1.75rem] bg-[#041223]/95 p-6 border border-white/10">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Sample credentials</p>
            <p className="mt-3 text-white">admin@nexora.com</p>
            <p className="text-slate-300">SecurePass123!</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <label className="block text-sm font-medium text-slate-200">
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-3 w-full rounded-3xl border border-white/10 bg-[#020918] px-4 py-4 text-white outline-none transition focus:border-cyan-400"
            />
          </label>
          <label className="block text-sm font-medium text-slate-200">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-3 w-full rounded-3xl border border-white/10 bg-[#020918] px-4 py-4 text-white outline-none transition focus:border-cyan-400"
            />
          </label>
          {error && <div className="rounded-3xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center rounded-3xl bg-cyan-500 px-6 py-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}
