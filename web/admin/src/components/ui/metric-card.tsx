'use client';

import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: string | number;
  change?: number;
  icon: LucideIcon;
  accentColor?: string;
  live?: boolean;
  subtitle?: string;
}

const accentMap: Record<string, { bg: string; text: string; border: string; glow: string }> = {
  'electric-blue': { bg: 'bg-electric-blue/10', text: 'text-electric-blue', border: 'border-electric-blue/20', glow: 'shadow-electric-blue/20' },
  'neon-cyan': { bg: 'bg-neon-cyan/10', text: 'text-neon-cyan', border: 'border-neon-cyan/20', glow: 'shadow-neon-cyan/20' },
  'neon-green': { bg: 'bg-neon-green/10', text: 'text-neon-green', border: 'border-neon-green/20', glow: 'shadow-neon-green/20' },
  'electric-violet': { bg: 'bg-electric-violet/10', text: 'text-electric-violet', border: 'border-electric-violet/20', glow: 'shadow-electric-violet/20' },
  'warning': { bg: 'bg-warning/10', text: 'text-warning', border: 'border-warning/20', glow: 'shadow-warning/20' },
  'error': { bg: 'bg-error/10', text: 'text-error', border: 'border-error/20', glow: 'shadow-error/20' },
};

export function MetricCard({ label, value, change, icon: Icon, accentColor = 'electric-blue', live, subtitle }: MetricCardProps) {
  const accent = accentMap[accentColor] ?? accentMap['electric-blue'];

  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change === undefined || change === 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn(
        'bg-surface-dark rounded-2xl p-5 border relative overflow-hidden',
        'transition-shadow duration-300',
        accent.border,
        'hover:shadow-lg',
        accent.glow,
      )}
    >
      {/* Background glow effect */}
      <div
        className={cn('absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-20', accent.bg)}
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className={cn('p-2.5 rounded-xl', accent.bg)}>
            <Icon className={cn('w-5 h-5', accent.text)} />
          </div>

          {live && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neon-green/10 border border-neon-green/30">
              <div className="w-1.5 h-1.5 rounded-full bg-neon-green animate-pulse" />
              <span className="text-xs font-medium text-neon-green">LIVE</span>
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mb-1">
          <span className="text-2xl font-bold text-white tabular-nums">{value}</span>
        </div>

        {/* Label */}
        <p className="text-sm text-white/50">{label}</p>

        {/* Change indicator */}
        {change !== undefined && (
          <div className={cn(
            'flex items-center gap-1 mt-2 text-xs font-medium',
            isPositive && 'text-neon-green',
            isNegative && 'text-error',
            isNeutral && 'text-white/40',
          )}>
            {isPositive && <TrendingUp className="w-3 h-3" />}
            {isNegative && <TrendingDown className="w-3 h-3" />}
            {isNeutral && <Minus className="w-3 h-3" />}
            <span>
              {isPositive && '+'}
              {change}%
              {' '}
              <span className="text-white/30 font-normal">vs yesterday</span>
            </span>
          </div>
        )}

        {subtitle && (
          <p className="text-xs text-white/30 mt-1">{subtitle}</p>
        )}
      </div>
    </motion.div>
  );
}
