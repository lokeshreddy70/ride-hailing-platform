'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, AlertTriangle, Zap, MapPin, User, Car, Clock, CheckCircle, XCircle, Radio } from 'lucide-react';
import { useSafetyAlerts } from '@/hooks/use-dashboard';
import { cn } from '@/lib/utils';

const SEVERITY_CONFIG = {
  emergency: { color: 'text-error', bg: 'bg-error/10', border: 'border-error/30', badge: 'bg-error', label: 'EMERGENCY', ring: 'ring-error' },
  critical: { color: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400/30', badge: 'bg-orange-400', label: 'CRITICAL', ring: 'ring-orange-400' },
  warning: { color: 'text-warning', bg: 'bg-warning/10', border: 'border-warning/30', badge: 'bg-warning', label: 'WARNING', ring: 'ring-warning' },
  info: { color: 'text-electric-blue', bg: 'bg-electric-blue/10', border: 'border-electric-blue/30', badge: 'bg-electric-blue', label: 'INFO', ring: 'ring-electric-blue' },
};

const ALERT_TYPE_ICONS: Record<string, any> = {
  crash_detected: Zap,
  scream_detected: Radio,
  route_deviation: MapPin,
  sos_triggered: AlertTriangle,
  speed_violation: Car,
  driver_fatigue: User,
  unusual_stop: Clock,
  gps_tampering: Shield,
};

export default function SafetyCenterPage() {
  const { alerts, resolveAlert, escalateAlert } = useSafetyAlerts();
  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('open');

  const filteredAlerts = (alerts ?? []).filter((a: any) => {
    if (filterSeverity !== 'all' && a.severity !== filterSeverity) return false;
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    return true;
  });

  const emergencyCount = (alerts ?? []).filter((a: any) => a.severity === 'emergency' && a.status === 'open').length;
  const criticalCount = (alerts ?? []).filter((a: any) => a.severity === 'critical' && a.status === 'open').length;

  return (
    <div className="flex h-screen overflow-hidden bg-void">
      {/* Left: Alert list */}
      <div className="w-96 border-r border-border flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-3 mb-4">
            <div className={cn(
              'p-2 rounded-xl',
              emergencyCount > 0 ? 'bg-error/10 border border-error/30 animate-pulse' : 'bg-neon-green/10 border border-neon-green/30'
            )}>
              <Shield className={cn('w-5 h-5', emergencyCount > 0 ? 'text-error' : 'text-neon-green')} />
            </div>
            <div>
              <h1 className="font-bold text-white">AI Safety Command</h1>
              <p className="text-xs text-white/50">
                {emergencyCount > 0
                  ? <span className="text-error font-medium">{emergencyCount} emergency active</span>
                  : <span className="text-neon-green">All systems nominal</span>}
              </p>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Emergency', count: emergencyCount, color: 'text-error' },
              { label: 'Critical', count: criticalCount, color: 'text-orange-400' },
              { label: 'Open', count: (alerts ?? []).filter((a: any) => a.status === 'open').length, color: 'text-warning' },
            ].map((stat) => (
              <div key={stat.label} className="bg-surface-card rounded-xl p-3 text-center border border-border">
                <div className={cn('text-xl font-bold', stat.color)}>{stat.count}</div>
                <div className="text-xs text-white/40">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-border flex gap-2">
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            className="flex-1 bg-surface-card border border-border rounded-lg px-3 py-2 text-sm text-white appearance-none"
          >
            <option value="all">All Severity</option>
            <option value="emergency">Emergency</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="flex-1 bg-surface-card border border-border rounded-lg px-3 py-2 text-sm text-white appearance-none"
          >
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="all">All Status</option>
          </select>
        </div>

        {/* Alert list */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence>
            {filteredAlerts.map((alert: any, i: number) => {
              const config = SEVERITY_CONFIG[alert.severity as keyof typeof SEVERITY_CONFIG];
              const Icon = ALERT_TYPE_ICONS[alert.alertType] ?? AlertTriangle;

              return (
                <motion.button
                  key={alert.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => setSelectedAlert(alert)}
                  className={cn(
                    'w-full text-left p-4 border-b border-border hover:bg-surface-card transition-colors',
                    selectedAlert?.id === alert.id && 'bg-surface-card',
                    alert.severity === 'emergency' && 'border-l-2 border-l-error',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn('p-2 rounded-lg flex-shrink-0', config.bg)}>
                      <Icon className={cn('w-4 h-4', config.color)} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded', config.badge, 'text-white')}>
                          {config.label}
                        </span>
                        {alert.severity === 'emergency' && (
                          <span className="w-2 h-2 rounded-full bg-error animate-pulse flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-sm font-medium text-white truncate">
                        {formatAlertType(alert.alertType)}
                      </p>
                      <p className="text-xs text-white/40 mt-0.5 truncate">
                        Ride #{alert.rideId?.slice(0, 8)} · {formatTime(alert.triggeredAt)}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Alert detail */}
      <div className="flex-1 overflow-y-auto">
        {selectedAlert ? (
          <AlertDetail
            alert={selectedAlert}
            onResolve={() => { resolveAlert(selectedAlert.id); setSelectedAlert(null); }}
            onEscalate={() => escalateAlert(selectedAlert.id)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="p-6 rounded-2xl bg-surface-card border border-border mb-4">
              <Shield className="w-12 h-12 text-white/20 mx-auto" />
            </div>
            <p className="text-white/40 text-sm">Select an alert to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AlertDetail({ alert, onResolve, onEscalate }: { alert: any; onResolve: () => void; onEscalate: () => void }) {
  const config = SEVERITY_CONFIG[alert.severity as keyof typeof SEVERITY_CONFIG];
  const Icon = ALERT_TYPE_ICONS[alert.alertType] ?? AlertTriangle;

  return (
    <motion.div
      key={alert.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Alert header */}
      <div className={cn('p-5 rounded-2xl border', config.bg, config.border)}>
        <div className="flex items-start gap-4">
          <div className={cn('p-3 rounded-xl', config.bg)}>
            <Icon className={cn('w-7 h-7', config.color)} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className={cn('text-sm font-bold', config.color)}>{config.label}</span>
              {alert.severity === 'emergency' && (
                <span className="text-xs text-error animate-pulse font-medium">● ACTIVE</span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white">{formatAlertType(alert.alertType)}</h2>
            <p className="text-white/60 mt-1 text-sm">{alert.description}</p>
            <p className="text-white/30 text-xs mt-2">Triggered {formatTime(alert.triggeredAt)}</p>
          </div>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Ride ID', value: alert.rideId },
          { label: 'Driver ID', value: alert.driverId },
          { label: 'AI Confidence', value: `${Math.round(alert.aiConfidence * 100)}%` },
          { label: 'Status', value: alert.status },
          { label: 'Location', value: alert.address ?? 'Unknown' },
          { label: 'Contacts Notified', value: alert.contactsNotified?.length ?? 0 },
        ].map((item) => (
          <div key={item.label} className="bg-surface-card rounded-xl p-4 border border-border">
            <p className="text-xs text-white/40 mb-1">{item.label}</p>
            <p className="text-sm font-medium text-white truncate">{item.value ?? '—'}</p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onResolve}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-neon-green/10 border border-neon-green/30 text-neon-green font-medium hover:bg-neon-green/20 transition-colors"
        >
          <CheckCircle className="w-4 h-4" />
          Mark Resolved
        </button>
        <button
          onClick={onEscalate}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-error/10 border border-error/30 text-error font-medium hover:bg-error/20 transition-colors"
        >
          <AlertTriangle className="w-4 h-4" />
          Escalate
        </button>
      </div>
    </motion.div>
  );
}

function formatAlertType(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatTime(timestamp: string): string {
  try {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(
      Math.round((new Date(timestamp).getTime() - Date.now()) / 60000),
      'minute'
    );
  } catch {
    return timestamp;
  }
}
