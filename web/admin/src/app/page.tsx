import Link from 'next/link';
import { Activity, BarChart3, Car, Shield, User, Users } from 'lucide-react';
import { PanelCard } from '@/components/panel-card';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-surface via-[#081122] to-[#020610] px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 rounded-3xl border border-white/10 bg-[#08172d]/80 p-8 shadow-panel backdrop-blur-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="mb-3 text-sm uppercase tracking-[0.4em] text-cyan-300/80">NEXORA Operations</p>
              <h1 className="text-4xl font-semibold tracking-tight text-white">Admin control center for rides, drivers, and platform safety.</h1>
              <p className="mt-4 max-w-2xl text-slate-300">Manage all panels from one centralized dashboard. The admin app is built to operate the whole mobility platform with real-time insights and operational controls.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:flex lg:items-center">
              <Link href="/dashboard" className="rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-xl shadow-cyan-500/20 transition hover:bg-cyan-400">
                View operations dashboard
              </Link>
              <Link href="/rides" className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-400/40 hover:text-white">
                Ride management
              </Link>
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          <PanelCard icon={Users} label="Drivers" value="128 online" description="Real-time driver availability and metrics." />
          <PanelCard icon={Car} label="Active rides" value="42 in progress" description="Current trip performance and dispatch status." />
          <PanelCard icon={Shield} label="Safety" value="98% score" description="Platform safety events and incident monitoring." />
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Customer panel</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Rider portal</h2>
            <p className="mt-3 text-slate-300">The customer panel is available separately for booking, tracking, and support.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="http://localhost:3200" className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">Open rider panel</Link>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver panel</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Driver dashboard</h2>
            <p className="mt-3 text-slate-300">Driver operations are separated for booking acceptance, earnings, and safety alerts.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="http://localhost:3300" className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">Open driver panel</Link>
            </div>
          </div>
          <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Platform</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Deploy locally</h2>
            <p className="mt-3 text-slate-300">All local platform services can be launched with Docker Compose.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard" className="rounded-full border border-cyan-500 px-4 py-2 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/10">See stack details</Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
