'use client';

interface SafetyAlert {
  id: string;
  title: string;
  description: string;
  severity: string;
}

export function SafetyAlertsPanel({ alerts }: { alerts: SafetyAlert[] }) {
  return (
    <div className="bg-surface-dark rounded-2xl border border-border p-5">
      <h3 className="font-semibold text-white mb-4">Safety Alerts</h3>
      <div className="space-y-3">
        {alerts.length === 0 ? (
          <p className="text-sm text-white/50">No alerts at the moment.</p>
        ) : (
          alerts.map((alert) => (
            <div key={alert.id} className="rounded-2xl bg-white/5 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-white">{alert.title}</p>
                <span className="text-xs uppercase text-white/50">{alert.severity}</span>
              </div>
              <p className="mt-2 text-sm text-white/60">{alert.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
