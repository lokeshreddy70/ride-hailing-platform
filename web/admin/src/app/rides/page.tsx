import { Clock, MapPin, Users } from 'lucide-react';

const rides = [
  { id: 'NEX-3051', route: 'Airport → Downtown', eta: '7 min', passengers: 2, status: 'In progress' },
  { id: 'NEX-3098', route: 'Tech Park → Mall', eta: '12 min', passengers: 1, status: 'Assigned' },
  { id: 'NEX-3122', route: 'Station → University', eta: '3 min', passengers: 3, status: 'Arriving' },
];

export default function RidesPage() {
  return (
    <main className="min-h-screen px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07111f]/90 p-8 shadow-panel glass-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Ride operations</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Smart route orchestration for the next wave of mobility.</h1>
          <p className="mt-3 text-slate-300">Command dynamic ride assignments and unlock predictive lane utilization across the city.</p>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Total active rides</p>
            <p className="mt-4 text-4xl font-semibold text-white">42</p>
            <p className="mt-3 text-slate-300">Every ride is routed with a safety-first corridor by default.</p>
          </div>
          <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Average ETA</p>
            <p className="mt-4 text-4xl font-semibold text-white">9 min</p>
            <p className="mt-3 text-slate-300">Predictive ETAs adapt to real-time traffic and passenger readiness.</p>
          </div>
          <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
            <p className="text-sm text-slate-400">Active drivers</p>
            <p className="mt-4 text-4xl font-semibold text-white">128</p>
            <p className="mt-3 text-slate-300">Driver readiness is measured with fatigue, route load, and support status.</p>
          </div>
        </section>

        <section className="mt-10 overflow-hidden rounded-[2rem] border border-white/10 bg-[#081527]/95 shadow-panel">
          <div className="grid gap-6 lg:grid-cols-[0.8fr_0.2fr] p-6">
            <div className="space-y-5">
              <div className="flex items-center gap-3 text-sm uppercase tracking-[0.32em] text-cyan-300/70">
                <MapPin className="h-4 w-4" />
                Live route pulse
              </div>
              <h2 className="text-3xl font-semibold text-white">High-value corridors and passenger readiness</h2>
              <p className="text-slate-300">Analyze current journey clusters, heatmap demand, and dispatch the highest performing vehicles where they are needed most.</p>
            </div>
            <div className="rounded-3xl bg-[#041224]/95 p-6 text-slate-300">
              <div className="flex items-center justify-between gap-4 text-sm text-slate-400">
                <span>Route health</span>
                <span>96%</span>
              </div>
              <div className="mt-4 h-2 rounded-full bg-white/10">
                <div className="h-full w-5/6 rounded-full bg-cyan-400" />
              </div>
              <p className="mt-4 text-slate-300">Predictive route shifts trigger before congestion peaks.</p>
            </div>
          </div>

          <div className="overflow-x-auto bg-[#06111f]/95 p-6">
            <table className="min-w-full text-left text-sm text-slate-200">
              <thead className="border-b border-white/10 text-slate-300">
                <tr>
                  <th className="px-5 py-4">Ride ID</th>
                  <th className="px-5 py-4">Route</th>
                  <th className="px-5 py-4">ETA</th>
                  <th className="px-5 py-4">Passengers</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {rides.map((ride) => (
                  <tr key={ride.id} className="border-t border-white/10 hover:bg-white/5">
                    <td className="px-5 py-4 font-semibold text-white">{ride.id}</td>
                    <td className="px-5 py-4">{ride.route}</td>
                    <td className="px-5 py-4 flex items-center gap-2 text-slate-200"><Clock className="h-4 w-4 text-cyan-300" />{ride.eta}</td>
                    <td className="px-5 py-4">{ride.passengers}</td>
                    <td className="px-5 py-4 text-cyan-300">{ride.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
