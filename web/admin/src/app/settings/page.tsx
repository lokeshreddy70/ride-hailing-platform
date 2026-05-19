import { Shield, Sparkles } from 'lucide-react';

export default function SettingsPage() {
  return (
    <main className="min-h-screen px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 rounded-[2rem] border border-white/10 bg-[#07111f]/90 p-8 shadow-panel glass-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Platform controls</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Adaptive governance and feature strategy.</h1>
          <p className="mt-3 text-slate-300">Fine-tune machine-guided ride behavior, privacy settings, and autonomous service rules from a unified control space.</p>
        </header>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[2rem] border border-white/10 bg-[#081427]/95 p-8 shadow-panel glass-panel">
            <div className="mb-5 flex items-center gap-3 text-cyan-300">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Adaptive ride policies</h2>
            </div>
            <p className="text-slate-300">Fine-tune dynamic fares, queue prioritization, and safety-weighted route goals while preserving passenger experience.</p>
          </div>
          <div className="rounded-[2rem] border border-white/10 bg-[#081427]/95 p-8 shadow-panel glass-panel">
            <div className="mb-5 flex items-center gap-3 text-cyan-300">
              <Shield className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Trust & safety</h2>
            </div>
            <p className="text-slate-300">Manage driver trust score thresholds, incident escalation workflows, and automated safety enforcement rules.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
