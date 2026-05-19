import { MapPin, Shield, Timer } from 'lucide-react';

const drivers = [
  { name: 'Asha Kumar', status: 'Online', lastRide: '5 min ago' },
  { name: 'Rajesh Singh', status: 'On trip', lastRide: '2 min ago' },
  { name: 'Sneha Patel', status: 'Idle', lastRide: '20 min ago' },
];

export default function DriversPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-surface via-[#08172d] to-[#020610] px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Driver operations</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Real-time driver monitoring</h1>
          <p className="mt-3 text-slate-300">Monitor driver availability, safety checks, and fleet readiness from a single admin view.</p>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-surface p-6 shadow-panel">
            <p className="text-sm text-slate-400">Verified drivers</p>
            <p className="mt-4 text-3xl font-semibold text-white">236</p>
          </div>
          <div className="rounded-3xl bg-surface p-6 shadow-panel">
            <p className="text-sm text-slate-400">Pending alerts</p>
            <p className="mt-4 text-3xl font-semibold text-white">3</p>
          </div>
          <div className="rounded-3xl bg-surface p-6 shadow-panel">
            <p className="text-sm text-slate-400">Fleet coverage</p>
            <p className="mt-4 text-3xl font-semibold text-white">93%</p>
          </div>
        </section>

        <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-surface shadow-panel">
          <table className="min-w-full border-collapse text-left text-sm text-slate-200">
            <thead className="bg-[#091226] text-slate-300">
              <tr>
                <th className="px-6 py-4">Driver</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last ride</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.name} className="border-t border-white/5 hover:bg-white/5">
                  <td className="px-6 py-4 font-semibold text-white">{driver.name}</td>
                  <td className="px-6 py-4 text-cyan-300">{driver.status}</td>
                  <td className="px-6 py-4">{driver.lastRide}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
