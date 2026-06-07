'use client';

import { useEffect, useState } from 'react';
import { Clock, MapPin, Users } from 'lucide-react';
import { AuthGuard } from '@/components/AuthGuard';
import { apiRequest } from '@/lib/auth';

interface Booking {
  id: string;
  rider: string;
  pickup: string;
  destination: string;
  status: string;
  etaMinutes: number;
}

export default function RidesPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pickup, setPickup] = useState('Downtown Hub');
  const [destination, setDestination] = useState('Airport');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    async function loadBookings() {
      try {
        const data = await apiRequest('/bookings');
        setBookings(data.bookings);
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'Unable to load bookings');
      }
    }
    loadBookings();
  }, []);

  async function handleBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('Booking ride…');

    try {
      const result = await apiRequest('/book', {
        method: 'POST',
        body: JSON.stringify({ pickup, destination }),
      });
      setBookings((current) => [result.booking, ...current]);
      setStatus('Ride confirmed and queued for dispatch.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Booking failed');
    }
  }

  return (
    <AuthGuard>
      <main className="min-h-screen px-6 py-8 text-slate-100">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07111f]/95 p-8 shadow-panel glass-panel">
            <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Ride operations</p>
            <h1 className="mt-3 text-4xl font-semibold text-white">Smart route orchestration for the next wave of mobility.</h1>
            <p className="mt-3 text-slate-300">Command ride assignments and keep bookings flowing with a predictive service layer.</p>
          </header>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
              <p className="text-sm text-slate-400">Active bookings</p>
              <p className="mt-4 text-4xl font-semibold text-white">{bookings.length}</p>
              <p className="mt-3 text-slate-300">Live booking volume from the backend API.</p>
            </div>
            <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
              <p className="text-sm text-slate-400">Average ETA</p>
              <p className="mt-4 text-4xl font-semibold text-white">9 min</p>
              <p className="mt-3 text-slate-300">Predicted arrival window for new assignments.</p>
            </div>
            <div className="rounded-3xl bg-[#04101d]/90 p-6 border border-white/10 shadow-panel">
              <p className="text-sm text-slate-400">Customer requests</p>
              <p className="mt-4 text-4xl font-semibold text-white">Real-time</p>
              <p className="mt-3 text-slate-300">Rides are fulfilled with authenticated customer booking flows.</p>
            </div>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <div className="rounded-[2rem] border border-white/10 bg-[#081527]/95 p-8 shadow-panel glass-panel">
              <div className="flex items-center gap-3 text-sm uppercase tracking-[0.32em] text-cyan-300/70">
                <MapPin className="h-4 w-4" />
                Live ride queue
              </div>
              <h2 className="mt-4 text-3xl font-semibold text-white">Confirmed bookings and dispatch readiness</h2>
              <p className="mt-4 text-slate-300">New bookings are validated, queued, and visible to the fleet in real time.</p>
              <div className="mt-6 space-y-4">
                {status && <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/10 p-4 text-slate-200">{status}</div>}
                <form onSubmit={handleBook} className="grid gap-4">
                  <label className="grid gap-2 text-slate-200">
                    Pickup location
                    <input value={pickup} onChange={(event) => setPickup(event.target.value)} className="rounded-3xl border border-white/10 bg-[#020918] px-4 py-3 text-white outline-none focus:border-cyan-400" />
                  </label>
                  <label className="grid gap-2 text-slate-200">
                    Destination
                    <input value={destination} onChange={(event) => setDestination(event.target.value)} className="rounded-3xl border border-white/10 bg-[#020918] px-4 py-3 text-white outline-none focus:border-cyan-400" />
                  </label>
                  <button className="rounded-3xl bg-cyan-500 px-6 py-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">Confirm booking</button>
                </form>
              </div>
            </div>
            <div className="rounded-[2rem] border border-white/10 bg-[#081527]/95 p-8 shadow-panel glass-panel">
              <h3 className="text-xl font-semibold text-white">Latest ride activity</h3>
              <p className="mt-4 text-slate-300">Recent bookings appear instantly below after they are created.</p>
            </div>
          </div>

          <div className="mt-10 overflow-hidden rounded-[2rem] border border-white/10 bg-[#06111f]/95 shadow-panel">
            <table className="min-w-full text-left text-sm text-slate-200">
              <thead className="border-b border-white/10 text-slate-300">
                <tr>
                  <th className="px-5 py-4">Booking</th>
                  <th className="px-5 py-4">Route</th>
                  <th className="px-5 py-4">ETA</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id} className="border-t border-white/10 hover:bg-white/5">
                    <td className="px-5 py-4 font-semibold text-white">{booking.id}</td>
                    <td className="px-5 py-4">{booking.pickup} → {booking.destination}</td>
                    <td className="px-5 py-4 flex items-center gap-2 text-slate-200"><Clock className="h-4 w-4 text-cyan-300" />{booking.etaMinutes} min</td>
                    <td className="px-5 py-4 text-cyan-300">{booking.status}</td>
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
