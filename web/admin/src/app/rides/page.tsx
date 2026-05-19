import { Clock, MapPin, Users } from 'lucide-react';

const rides = [
  { id: 'NEX-3051', route: 'Airport → Downtown', eta: '7 min', passengers: 2, status: 'In progress' },
  { id: 'NEX-3098', route: 'Tech Park → Mall', eta: '12 min', passengers: 1, status: 'Assigned' },
  { id: 'NEX-3122', route: 'Station → University', eta: '3 min', passengers: 3, status: 'Arriving' },
];

export default function RidesPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-surface via-[#08172d] to-[#020610] px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Ride operations</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Manage active trips</h1>
          <p className="mt-3 text-slate-300">See the current ride queue, trip status, and route assignments for real-time dispatch.</p>
        </header>

        <section className="rounded-3xl border border-white/10 bg-[#091226]/90 p-6 shadow-panel">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-sm text-slate-400">Total active rides</p>
              <p className="mt-3 text-3xl font-semibold text-white">42</p>
            </div>
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-sm text-slate-400">Average ETA</p>
              <p className="mt-3 text-3xl font-semibold text-white">9 min</p>
            </div>
            <div className="rounded-3xl bg-surface p-5">
              <p className="text-sm text-slate-400">Active drivers</p>
              <p className="mt-3 text-3xl font-semibold text-white">128</p>
            </div>
          </div>

          <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-surface">
            <table className="min-w-full border-collapse text-left text-sm text-slate-200">
              <thead className="bg-[#091226] text-slate-300">
                <tr>
                  <th className="px-6 py-4">Ride ID</th>
                  <th className="px-6 py-4">Route</th>
                  <th className="px-6 py-4">ETA</th>
                  <th className="px-6 py-4">Passengers</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {rides.map((ride) => (
                  <tr key={ride.id} className="border-t border-white/5 hover:bg-white/5">
                    <td className="px-6 py-4 font-semibold text-white">{ride.id}</td>
                    <td className="px-6 py-4">{ride.route}</td>
                    <td className="px-6 py-4">{ride.eta}</td>
                    <td className="px-6 py-4">{ride.passengers}</td>
                    <td className="px-6 py-4 text-cyan-300">{ride.status}</td>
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
