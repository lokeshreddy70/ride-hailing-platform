'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Car, Users, TrendingUp, Shield, MapPin, Clock, AlertTriangle, Zap, Activity, DollarSign } from 'lucide-react';
import { useDashboardMetrics, useRealtimeRides, useSafetyAlerts } from '@/hooks/use-dashboard';
import { MetricCard } from '@/components/ui/metric-card';
import { LiveRideMap } from '@/components/maps/live-ride-map';
import { SafetyAlertsPanel } from '@/components/ui/safety-alerts-panel';
import { RecentRidesTable } from '@/components/tables/recent-rides-table';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { metrics, isLoading } = useDashboardMetrics();
  const { rides } = useRealtimeRides();
  const { alerts } = useSafetyAlerts();
  const [selectedMetricPeriod, setSelectedMetricPeriod] = useState<'today' | 'week' | 'month'>('today');

  return (
    <div className="flex flex-col gap-6 p-6 min-h-screen bg-void">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-white">Operations Overview</h1>
          <p className="text-sm text-white/50 mt-1">
            Real-time platform intelligence · {new Date().toLocaleDateString('en-IN', { dateStyle: 'full' })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-neon-green/10 border border-neon-green/30">
            <div className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
            <span className="text-xs font-medium text-neon-green">LIVE</span>
          </div>

          <div className="flex gap-1 bg-surface-card rounded-xl p-1 border border-border">
            {(['today', 'week', 'month'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setSelectedMetricPeriod(period)}
                className={cn(
                  'px-4 py-1.5 rounded-lg text-xs font-medium transition-all capitalize',
                  selectedMetricPeriod === period
                    ? 'bg-electric-blue text-white'
                    : 'text-white/50 hover:text-white'
                )}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Key Metrics Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <MetricCard
          label="Active Rides"
          value={metrics?.activeRides ?? 0}
          change={metrics?.activeRidesChange}
          icon={Car}
          accentColor="electric-blue"
          live
        />
        <MetricCard
          label="Online Drivers"
          value={metrics?.onlineDrivers ?? 0}
          change={metrics?.driverChange}
          icon={Users}
          accentColor="neon-cyan"
          live
        />
        <MetricCard
          label="Today Revenue"
          value={`₹${(metrics?.todayRevenue ?? 0).toLocaleString('en-IN')}`}
          change={metrics?.revenueChange}
          icon={DollarSign}
          accentColor="neon-green"
        />
        <MetricCard
          label="Safety Score"
          value={`${metrics?.safetyScore ?? 100}%`}
          change={metrics?.safetyChange}
          icon={Shield}
          accentColor={metrics?.safetyScore && metrics.safetyScore < 90 ? 'error' : 'neon-green'}
        />
      </motion.div>

      {/* Secondary metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <MetricCard label="Avg Wait Time" value={`${metrics?.avgWaitMin ?? 0}m`} icon={Clock} accentColor="warning" />
        <MetricCard label="Total Trips" value={(metrics?.totalTrips ?? 0).toLocaleString()} icon={Activity} accentColor="electric-violet" />
        <MetricCard label="New Users" value={metrics?.newUsers ?? 0} icon={TrendingUp} accentColor="neon-cyan" />
        <MetricCard label="Open Alerts" value={alerts?.length ?? 0} icon={AlertTriangle} accentColor={alerts && alerts.length > 0 ? 'error' : 'neon-green'} />
      </motion.div>

      {/* Main grid: Map + Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Live Map — 3/5 width */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="xl:col-span-3 bg-surface-dark rounded-2xl border border-border overflow-hidden"
          style={{ height: 480 }}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-electric-blue" />
              <h3 className="font-semibold text-white">Live Fleet Map</h3>
              <span className="text-xs text-white/40">{rides?.length ?? 0} rides</span>
            </div>
            <div className="flex gap-3 text-xs text-white/50">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-neon-green inline-block" />Available</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-electric-blue inline-block" />On Trip</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-warning inline-block" />Alert</span>
            </div>
          </div>
          <LiveRideMap rides={rides ?? []} />
        </motion.div>

        {/* Right panel — 2/5 width */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25 }}
          className="xl:col-span-2 flex flex-col gap-4"
        >
          {/* Revenue chart */}
          <div className="bg-surface-dark rounded-2xl border border-border p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Revenue Trend</h3>
              <span className="text-xs text-neon-green flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                +{metrics?.revenueChange ?? 0}% vs yesterday
              </span>
            </div>
            <ResponsiveContainer width="100%" height={140}>
              <AreaChart data={metrics?.hourlyRevenue ?? []}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0A84FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1E4A" />
                <XAxis dataKey="hour" stroke="#ffffff30" tick={{ fontSize: 10, fill: '#ffffff50' }} />
                <YAxis stroke="#ffffff30" tick={{ fontSize: 10, fill: '#ffffff50' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111130', border: '1px solid #1E1E4A', borderRadius: 12 }}
                  labelStyle={{ color: '#ffffff' }}
                  itemStyle={{ color: '#0A84FF' }}
                />
                <Area type="monotone" dataKey="amount" stroke="#0A84FF" fill="url(#revenueGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Safety alerts */}
          <SafetyAlertsPanel alerts={alerts?.slice(0, 4) ?? []} />

          {/* Ride categories */}
          <div className="bg-surface-dark rounded-2xl border border-border p-5">
            <h3 className="font-semibold text-white mb-4">Ride Categories</h3>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={metrics?.ridesByCategory ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1E4A" />
                <XAxis dataKey="category" stroke="#ffffff30" tick={{ fontSize: 10, fill: '#ffffff50' }} />
                <YAxis stroke="#ffffff30" tick={{ fontSize: 10, fill: '#ffffff50' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111130', border: '1px solid #1E1E4A', borderRadius: 12 }}
                  labelStyle={{ color: '#ffffff' }}
                />
                <Bar dataKey="count" fill="#6B21FF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Recent Rides Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-surface-dark rounded-2xl border border-border"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-semibold text-white">Recent Rides</h3>
          <button className="text-xs text-electric-blue hover:underline">View all</button>
        </div>
        <RecentRidesTable />
      </motion.div>
    </div>
  );
}
