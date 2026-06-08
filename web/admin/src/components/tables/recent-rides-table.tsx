'use client';

interface RideRecord {
  id: string;
  origin: string;
  destination: string;
  status: string;
  duration: string;
}

export function RecentRidesTable() {
  const rides: RideRecord[] = [
    { id: 'R-1001', origin: 'MG Road', destination: 'Koramangala', status: 'Completed', duration: '18m' },
    { id: 'R-1002', origin: 'Whitefield', destination: 'Airport', status: 'On Trip', duration: '24m' },
    { id: 'R-1003', origin: 'Domlur', destination: 'Yelahanka', status: 'Scheduled', duration: '32m' },
  ];

  return (
    <div className="overflow-hidden rounded-2xl bg-surface-dark">
      <table className="min-w-full border-separate border-spacing-0">
        <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/50">
          <tr>
            <th className="px-6 py-4">Ride ID</th>
            <th className="px-6 py-4">Route</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4">Duration</th>
          </tr>
        </thead>
        <tbody>
          {rides.map((ride) => (
            <tr key={ride.id} className="border-t border-white/10">
              <td className="px-6 py-4 text-sm text-white">{ride.id}</td>
              <td className="px-6 py-4 text-sm text-white/70">{ride.origin} → {ride.destination}</td>
              <td className="px-6 py-4 text-sm text-white">{ride.status}</td>
              <td className="px-6 py-4 text-sm text-white/60">{ride.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
