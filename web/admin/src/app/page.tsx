import Link from 'next/link';
import { Activity, BarChart3, Car, Shield, Users } from 'lucide-react';
import { PanelCard } from '@/components/panel-card';

const featureCards = [
  {
    label: 'Predictive dispatch',
    value: 'AI-powered',
    description: 'Route demand ahead of time and align drivers to the highest-value corridors.',
    icon: Activity,
  },
  {
    label: 'Fleet health',
    value: '99.7% uptime',
    description: 'Monitor readiness with autonomous incident detection and safety alerts.',
    icon: Shield,
  },
  {
    label: 'Sustainability',
    value: 'Eco-optimized',
    description: 'Match trips to the cleanest routes and minimize idle emissions.',
    icon: Car,
  },
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <section className="space-y-8 rounded-[2.5rem] border border-white/10 bg-[#07101f]/85 p-10 shadow-panel glass-panel overflow-hidden relative">
          <div className="glow-ring" />
          <div className="grid gap-8 xl:grid-cols-[1.3fr_0.9fr]">
            <div className="space-y-6">
              <p className="feature-pill">Futuristic mobility command</p>
              <h1 className="text-5xl font-semibold tracking-tight text-white sm:text-6xl">NEXORA is the command center for next-wave mobility.</h1>
              <p className="max-w-2xl text-lg leading-8 text-slate-300">Operate a future-ready transport network with predictive demand, dynamic safety routing, and seamless multi-panel experiences for riders, drivers, and administrators.</p>
              <div className="flex flex-wrap gap-4">
                <Link href="/dashboard" className="rounded-3xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">Open command dashboard</Link>
                <Link href="/rides" className="rounded-3xl border border-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/40">Explore ride control</Link>
              </div>
            </div>
            <div className="rounded-[2rem] border border-cyan-500/10 bg-[#061020]/95 p-8 shadow-panel">
              <div className="mb-6 flex items-center justify-between rounded-3xl bg-[#02101c]/80 p-5">
                <div>
                  <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Edge AI pulse</p>
                  <p className="mt-3 text-3xl font-semibold text-white">Demand surge 12% ↑</p>
                </div>
                <div className="status-pill">Live</div>
              </div>
              <div className="space-y-4 text-slate-300">
                <p>Deploy instant route clusters based on predicted rider density and safety metrics.</p>
                <p>Auto-prioritize corridors with adaptive capacity smoothing and driver availability.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-3">
          {featureCards.map((item) => (
            <PanelCard key={item.label} label={item.label} value={item.value} description={item.description} icon={item.icon} />
          ))}
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="rounded-[2rem] border border-white/10 bg-[#091226]/90 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Rider intelligence</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Next-gen passenger experience</h2>
            <p className="mt-3 text-slate-300">Deliver predictive pickup guidance, voice-assisted support, and eco-friendly routing to every rider.</p>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#091226]/90 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver command</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Smart driver orchestration</h2>
            <p className="mt-3 text-slate-300">Empower drivers with earnings forecasts, shift recommendations, and safety-ready dispatch.</p>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#091226]/90 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Platform control</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Safe, scalable, and adaptive</h2>
            <p className="mt-3 text-slate-300">Manage incidents, trust scores, and operational policies from one unified console.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
