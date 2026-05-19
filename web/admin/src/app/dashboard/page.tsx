import { Activity, DollarSign, Shield, Users } from 'lucide-react';
import { MetricCard } from '@/components/metric-card';

const stats = [
  { label: 'Active rides', value: '42', icon: Activity, accent: 'bg-cyan-500' },
  { label: 'Online drivers', value: '128', icon: Users, accent: 'bg-violet-500' },
  { label: 'Today\'s revenue', value: '₹76.4K', icon: DollarSign, accent: 'bg-emerald-400' },
  { label: 'Safety score', value: '98%', icon: Shield, accent: 'bg-sky-400' },
];

const insights = [
  { title: 'Demand pulse', value: 'Up 14%', description: 'Forecasted peak corridors for the next hour.' },
  { title: 'Green route adoption', value: '62%', description: 'Trips optimized for minimal emissions.' },
  { title: 'Risk alerts', value: '3 active', description: 'High-priority safety events being tracked.' },
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07111f]/95 p-8 shadow-panel glass-panel">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Operations dashboard</p>
              <h1 className="mt-3 text-4xl font-semibold text-white">Command the mobility network with adaptive intelligence.</h1>
            </div>
            <div className="rounded-3xl bg-[#08172d]/80 px-5 py-4 text-sm text-slate-300 ring-1 ring-white/10">
              Updated: {new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {insights.map((item) => (
              <div key={item.title} className="rounded-3xl bg-[#04101d]/95 p-6 border border-white/10 shadow-panel">
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">{item.title}</p>
                <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
                <p className="mt-2 text-slate-300">{item.description}</p>
              </div>
            ))}
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-4">
          {stats.map((item) => (
            <MetricCard key={item.label} label={item.label} value={item.value} icon={item.icon} accent={item.accent} />
          ))}
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/10 bg-[#091426]/95 p-8 shadow-panel glass-panel">
            <h2 className="text-xl font-semibold text-white">Platform resilience</h2>
            <p className="mt-4 text-slate-300">The system balances multi-modal ride orchestration, safe route intelligence, and predictive network control without sacrificing stability.</p>
            <ul className="mt-6 space-y-3 text-slate-300">
              <li>• Real-time surge balancing</li>
              <li>• Safety-weighted route selection</li>
              <li>• Auto-fallback driver workflows</li>
            </ul>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#091426]/95 p-8 shadow-panel glass-panel">
            <h2 className="text-xl font-semibold text-white">Trust and compliance</h2>
            <p className="mt-4 text-slate-300">Monitor driver scorecards, incident response, and verification status from a single command surface.</p>
            <div className="mt-6 grid gap-4">
              <div className="rounded-3xl bg-[#04111f]/95 p-5 border border-white/10">
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver trust score</p>
                <p className="mt-2 text-2xl font-semibold text-white">92.1</p>
              </div>
              <div className="rounded-3xl bg-[#04111f]/95 p-5 border border-white/10">
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Incident queue</p>
                <p className="mt-2 text-2xl font-semibold text-white">3 open cases</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
