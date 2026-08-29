'use client';

import {
  TrendingUp,
  DollarSign,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Deal } from '@/lib/types';

interface MetricsBarProps {
  deals: Deal[];
}

interface Metric {
  label: string;
  value: string;
  sublabel: string;
  icon: LucideIcon;
  iconColor: string;
  bg: string;
}

export function MetricsBar({ deals }: MetricsBarProps) {
  const activeDeals = deals.filter(
    (d) => d.stage !== 'won' && d.stage !== 'lost'
  );
  const pipelineValue = activeDeals.reduce((sum, d) => sum + d.dealSize, 0);
  const wonDeals = deals.filter((d) => d.stage === 'won');
  const wonRevenue = wonDeals.reduce((sum, d) => sum + d.dealSize, 0);
  const lostDeals = deals.filter((d) => d.stage === 'lost');
  const closedTotal = wonDeals.length + lostDeals.length;
  const conversionRate =
    closedTotal > 0 ? (wonDeals.length / closedTotal) * 100 : 0;

  const metrics: Metric[] = [
    {
      label: 'Active Deals',
      value: activeDeals.length.toString(),
      sublabel: `${deals.length} total in pipeline`,
      icon: Target,
      iconColor: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Pipeline Value',
      value: `$${(pipelineValue / 1000).toFixed(1)}k`,
      sublabel: 'Across active stages',
      icon: DollarSign,
      iconColor: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Conversion Rate',
      value: `${conversionRate.toFixed(0)}%`,
      sublabel: `${wonDeals.length} won / ${closedTotal} closed`,
      icon: TrendingUp,
      iconColor: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Won Revenue',
      value: `$${(wonRevenue / 1000).toFixed(1)}k`,
      sublabel: `${wonDeals.length} deals closed`,
      icon: Trophy,
      iconColor: 'text-violet-600',
      bg: 'bg-violet-50',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map((m) => {
        const Icon = m.icon;
        return (
          <div
            key={m.label}
            className="rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg',
                  m.bg
                )}
              >
                <Icon className={cn('h-4.5 w-4.5', m.iconColor)} />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold tracking-tight text-slate-900">
                {m.value}
              </p>
              <p className="text-sm font-medium text-slate-700">{m.label}</p>
              <p className="mt-0.5 text-xs text-slate-400">{m.sublabel}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
