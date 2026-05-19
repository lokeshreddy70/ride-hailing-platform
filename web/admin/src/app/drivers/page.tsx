import { MapPin, Shield, Timer } from 'lucide-react';

const drivers = [
  { name: 'Asha Kumar', status: 'Online', lastRide: '5 min ago' },
  { name: 'Rajesh Singh', status: 'On trip', lastRide: '2 min ago' },
  { name: 'Sneha Patel', status: 'Idle', lastRide: '20 min ago' },
];

export default function DriversPage() {
  return (
    <main className="min-h-screen px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07131f]/90 p-8 shadow-panel glass-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Driver operations</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Fleet intelligence for smart driver performance.</h1>
          <p className="mt-3 text-slate-300">Balance driver availability, earnings velocity, and safety readiness across the entire network.</p>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Verified drivers</p>
            <p className="mt-4 text-4xl font-semibold text-white">236</p>
            <p className="mt-3 text-slate-300">Fully vetted fleet with continuous trust scoring.</p>
          </div>
          <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Pending alerts</p>
            <p className="mt-4 text-4xl font-semibold text-white">3</p>
            <p className="mt-3 text-slate-300">Safety and support events prioritized for quick response.</p>
          </div>
          <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Fleet coverage</p>
            <p className="mt-4 text-4xl font-semibold text-white">93%</p>
            <p className="mt-3 text-slate-300">Smart routing keeps available drivers where rider demand is highest.</p>
          </div>
        </section>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/10 bg-[#081227]/95 p-8 shadow-panel glass-panel">
            <div className="flex items-center gap-3 text-slate-300">
              <MapPin className="h-5 w-5 text-cyan-300" />
              <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Coverage intelligence</p>
            </div>
            <h2 className="mt-4 text-3xl font-semibold text-white">Balanced driver deployment</h2>
            <p className="mt-4 text-slate-300">Assign drivers to zones with predictive gap analysis, congestion avoidance, and real-time route prioritization.</p>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#081227]/95 p-8 shadow-panel glass-panel">
            <div className="flex items-center gap-3 text-slate-300">
              <Shield className="h-5 w-5 text-cyan-300" />
              <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver safety</p>
            </div>
            <h2 className="mt-4 text-3xl font-semibold text-white">Adaptive alert readiness</h2>
            <p className="mt-4 text-slate-300">Monitor driver status, vehicle safety checks, and support readiness in a single command view.</p>
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-[2rem] border border-white/10 bg-[#06101d]/95 shadow-panel">
          <table className="min-w-full text-left text-sm text-slate-200">
            <thead className="bg-[#071425] text-slate-300">
              <tr>
                <th className="px-6 py-4">Driver</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Last ride</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.name} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4 font-semibold text-white">{driver.name}</td>
                  <td className="px-6 py-4 text-cyan-300">{driver.status}</td>
                  <td className="px-6 py-4 flex items-center gap-2 text-slate-200"><Timer className="h-4 w-4 text-slate-400" />{driver.lastRide}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
