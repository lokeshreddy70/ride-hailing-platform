import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent: string;
}

export function MetricCard({ label, value, icon: Icon, accent }: MetricCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-6 shadow-panel transition hover:border-cyan-400/40 hover:bg-[#0d1f39]/95">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-slate-400">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-white">{value}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${accent} text-white`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
