'use client';

import { useEffect, useState } from 'react';
import { Shield, Sparkles } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { apiRequest, clearAuthToken } from '@/lib/auth';

export default function SettingsPage() {
  const [profile, setProfile] = useState<{ name: string; email: string; role: string } | null>(null);
  const [health, setHealth] = useState<{ status: string; uptimeSeconds: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadInfo() {
      try {
        const [me, statusRes] = await Promise.all([apiRequest('/auth/me'), apiRequest('/health')]);
        setProfile(me.user);
        setHealth(statusRes);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load settings');
      }
    }
    loadInfo();
  }, []);

  return (
    <AuthGuard>
      <main className="min-h-screen px-6 py-8 text-slate-100">
        <div className="mx-auto max-w-5xl">
          <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07111f]/90 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Platform controls</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Adaptive governance and feature strategy.</h1>
            <p className="mt-3 text-slate-300">Fine-tune ride behavior, privacy policies, and incident workflows from a unified control surface.</p>
          </header>

          {error ? (
            <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-6 text-red-200">{error}</div>
          ) : (
            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-[2rem] border border-white/10 bg-[#081427]/95 p-8 shadow-panel glass-panel">
                <div className="mb-5 flex items-center gap-3 text-cyan-300">
                  <Sparkles className="h-5 w-5" />
                  <h2 className="text-lg font-semibold text-white">Profile & session</h2>
                </div>
                <p className="text-slate-300">Signed in as:</p>
                <div className="mt-5 space-y-3 rounded-3xl bg-[#041124]/95 p-6 border border-white/10">
                  <p className="text-slate-300">Name: <span className="font-semibold text-white">{profile?.name}</span></p>
                  <p className="text-slate-300">Email: <span className="font-semibold text-white">{profile?.email}</span></p>
                  <p className="text-slate-300">Role: <span className="font-semibold text-white">{profile?.role}</span></p>
                </div>
              </div>
              <div className="rounded-[2rem] border border-white/10 bg-[#081427]/95 p-8 shadow-panel glass-panel">
                <div className="mb-5 flex items-center gap-3 text-cyan-300">
                  <Shield className="h-5 w-5" />
                  <h2 className="text-lg font-semibold text-white">System health</h2>
                </div>
                <p className="text-slate-300">Backend uptime and service health are monitored here.</p>
                <div className="mt-6 space-y-3 rounded-3xl bg-[#041124]/95 p-6 border border-white/10">
                  <p className="text-slate-300">Status: <span className="font-semibold text-white">{health?.status || 'Loading…'}</span></p>
                  <p className="text-slate-300">Uptime: <span className="font-semibold text-white">{health ? `${Math.floor(health.uptimeSeconds / 60)} min` : 'Loading…'}</span></p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthToken();
                    window.location.href = '/login';
                  }}
                  className="mt-6 rounded-3xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  Sign out
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
    </AuthGuard>
  );
}
