import { Activity, DollarSign, Shield, Truck, Users } from 'lucide-react';
import { MetricCard } from '@/components/metric-card';

const stats = [
  { label: 'Active rides', value: '42', icon: Activity, accent: 'bg-cyan-500' },
  { label: 'Online drivers', value: '128', icon: Users, accent: 'bg-violet-500' },
  { label: 'Today\'s revenue', value: '₹76.4K', icon: DollarSign, accent: 'bg-emerald-400' },
  { label: 'Safety score', value: '98%', icon: Shield, accent: 'bg-sky-400' },
];

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-surface via-[#08172d] to-[#020610] px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Operations dashboard</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Live platform insights</h1>
          </div>
          <div className="rounded-3xl bg-[#08172d]/80 px-5 py-4 text-sm text-slate-300 ring-1 ring-white/10">
            Updated: {new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-4">
          {stats.map((item) => (
            <MetricCard key={item.label} label={item.label} value={item.value} icon={item.icon} accent={item.accent} />
          ))}
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
            <h2 className="text-xl font-semibold text-white">Platform health</h2>
            <p className="mt-4 text-slate-300">Backend services, queue throughput, and safety alerts are monitored from this place. The stack is built for reliability and live administration.</p>
            <ul className="mt-6 space-y-3 text-slate-300">
              <li>• PostgreSQL + PostGIS</li>
              <li>• Redis caching + session store</li>
              <li>• Kafka event bus</li>
              <li>• Multi-panel UI for customer, driver, and admin</li>
            </ul>
          </div>
          <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
            <h2 className="text-xl font-semibold text-white">Safety and compliance</h2>
            <p className="mt-4 text-slate-300">The admin panel includes fleet safety, driver trust scores, and support issue tracking.</p>
            <div className="mt-6 grid gap-4">
              <div className="rounded-2xl bg-surface p-5 text-slate-200 shadow-panel">
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Emergency queue</p>
                <p className="mt-2 text-lg font-semibold">4 high-risk alerts</p>
              </div>
              <div className="rounded-2xl bg-surface p-5 text-slate-200 shadow-panel">
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver compliance</p>
                <p className="mt-2 text-lg font-semibold">100% verification completed</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
