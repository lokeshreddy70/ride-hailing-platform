'use client';

interface LiveRideMapProps {
  rides: Array<{ id: string; status: string; origin?: string; destination?: string }>;
}

export function LiveRideMap({ rides }: LiveRideMapProps) {
  return (
    <div className="flex h-full items-center justify-center p-6 text-white/70">
      <div className="rounded-3xl border border-white/10 bg-surface-dark/80 p-8 text-center">
        <h2 className="mb-3 text-lg font-semibold text-white">Live Fleet Map</h2>
        <p className="text-sm text-white/50">This panel is a placeholder for the live map visualization.</p>
        <p className="mt-4 text-xs text-white/40">{rides.length} active ride(s) on the platform.</p>
      </div>
    </div>
  );
}
