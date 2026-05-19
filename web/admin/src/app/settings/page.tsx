import { Shield, Sparkles } from 'lucide-react';

export default function SettingsPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-surface via-[#08172d] to-[#020610] px-6 py-8 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 rounded-3xl border border-white/10 bg-[#091226]/90 p-8 shadow-panel">
          <p className="text-sm uppercase tracking-[0.32em] text-cyan-300/70">Platform controls</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">Platform settings</h1>
          <p className="mt-3 text-slate-300">Configure global platform settings, operational limits, and reporting behavior from the admin console.</p>
        </header>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-surface p-8 shadow-panel">
            <div className="mb-5 flex items-center gap-3 text-cyan-300">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Operational controls</h2>
            </div>
            <p className="text-slate-300">Control surge pricing, ride categories, and fleet dispatch priorities in one place.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-surface p-8 shadow-panel">
            <div className="mb-5 flex items-center gap-3 text-cyan-300">
              <Shield className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-white">Safety rules</h2>
            </div>
            <p className="text-slate-300">Manage driver safety thresholds, incident escalation protocols, and alert routing.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
