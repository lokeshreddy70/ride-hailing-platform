import type { LucideIcon } from 'lucide-react';

interface PanelCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  description: string;
}

export function PanelCard({ icon: Icon, label, value, description }: PanelCardProps) {
  return (
    <div className="rounded-3xl border border-white/10 bg-[#091226]/90 p-6 shadow-panel transition hover:border-cyan-400/40 hover:bg-[#0b1a30]/95">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.32em] text-slate-400">{label}</p>
          <p className="mt-4 text-3xl font-semibold text-white">{value}</p>
        </div>
        <div className="rounded-2xl bg-cyan-500/10 p-3 text-cyan-300">
          <Icon className="h-6 w-6" />
        </div>
      </div>
      <p className="mt-5 text-slate-300">{description}</p>
    </div>
  );
}
