'use client';

import { useEffect, useState } from 'react';
import { MapPin, Shield, Timer } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { apiRequest } from '@/lib/auth';

interface Driver {
  id: string;
  name: string;
  status: string;
  vehicle: string;
  rating: number;
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDrivers() {
      try {
        const data = await apiRequest('/drivers');
        setDrivers(data.drivers);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load driver data');
      }
    }
    loadDrivers();
  }, []);

  return (
    <AuthGuard>
      <main className="min-h-screen px-6 py-8 text-slate-100">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07131f]/90 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Driver operations</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Fleet intelligence for smart driver performance.</h1>
            <p className="mt-3 text-slate-300">Balance driver availability, earnings velocity, and safety readiness across the entire network.</p>
          </header>

          {error ? (
            <div className="rounded-3xl border border-red-500/20 bg-red-500/10 p-6 text-red-200">{error}</div>
          ) : (
            <section className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
                <p className="text-sm text-slate-400">Verified drivers</p>
                <p className="mt-4 text-4xl font-semibold text-white">{drivers.length}</p>
                <p className="mt-3 text-slate-300">Fully vetted fleet with continuous trust scoring.</p>
              </div>
              <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
                <p className="text-sm text-slate-400">Active riders</p>
                <p className="mt-4 text-4xl font-semibold text-white">{drivers.filter((driver) => driver.status === 'online').length}</p>
                <p className="mt-3 text-slate-300">Online drivers ready to accept new assignments.</p>
              </div>
              <div className="rounded-3xl bg-[#04121f]/90 p-6 border border-white/10 shadow-panel">
                <p className="text-sm text-slate-400">Safety alerts</p>
                <p className="mt-4 text-4xl font-semibold text-white">3</p>
                <p className="mt-3 text-slate-300">High-priority events monitored by the operations team.</p>
              </div>
            </section>
          )}

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-[2rem] border border-white/10 bg-[#081227]/95 p-8 shadow-panel glass-panel">
              <div className="flex items-center gap-3 text-slate-300">
                <MapPin className="h-5 w-5 text-cyan-300" />
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Coverage intelligence</p>
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">Balanced driver deployment</h2>
              <p className="mt-4 text-slate-300">Match drivers to demand zones using real-time location signals and safety-aware routing.</p>
            </div>
            <div className="rounded-[2rem] border border-white/10 bg-[#081227]/95 p-8 shadow-panel glass-panel">
              <div className="flex items-center gap-3 text-slate-300">
                <Shield className="h-5 w-5 text-cyan-300" />
                <p className="text-sm uppercase tracking-[0.32em] text-slate-400">Driver safety</p>
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">Adaptive alert readiness</h2>
              <p className="mt-4 text-slate-300">Safety checks and incident alerts are surfaced instantly for every online driver.</p>
            </div>
          </div>

          <div className="mt-10 overflow-hidden rounded-[2rem] border border-white/10 bg-[#06101d]/95 shadow-panel">
            <table className="min-w-full text-left text-sm text-slate-200">
              <thead className="bg-[#071425] text-slate-300">
                <tr>
                  <th className="px-6 py-4">Driver</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Vehicle</th>
                  <th className="px-6 py-4">Latest update</th>
                </tr>
              </thead>
              <tbody>
                {drivers.map((driver) => (
                  <tr key={driver.id} className="border-t border-white/10 hover:bg-white/5">
                    <td className="px-6 py-4 font-semibold text-white">{driver.name}</td>
                    <td className="px-6 py-4 text-cyan-300">{driver.status}</td>
                    <td className="px-6 py-4">{driver.vehicle}</td>
                    <td className="px-6 py-4 flex items-center gap-2 text-slate-200"><Timer className="h-4 w-4 text-slate-400" />{driver.status === 'online' ? 'Ready for dispatch' : driver.status === 'on-trip' ? 'On active ride' : 'Cooled down'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </AuthGuard>
  );
}
