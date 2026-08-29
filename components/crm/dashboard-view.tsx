'use client';

import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  Clock,
  CalendarClock,
  History,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Deal, ActivityEntry } from '@/lib/types';
import {
  STAGE_META,
  STAGE_ORDER,
  getInitials,
  getAvatarColor,
  formatRelativeDate,
  getTimeInStage,
} from '@/lib/types';

interface DashboardViewProps {
  deals: Deal[];
  onOpen: (deal: Deal) => void;
  allDeals: Deal[];
}

const STAGE_CHART_COLORS: Record<string, string> = {
  lead: '#94a3b8',
  contacted: '#3b82f6',
  proposal: '#f59e0b',
  won: '#10b981',
  lost: '#f43f5e',
};

const ACTIVITY_ICONS: Record<ActivityEntry['type'], string> = {
  created: 'calendar',
  stage_changed: 'git-branch',
  field_updated: 'history',
  note_added: 'message-square',
  tag_added: 'plus',
  tag_removed: 'trash',
  priority_changed: 'history',
  deal_size_changed: 'history',
  close_date_set: 'calendar-clock',
  reason_set: 'message-square',
};

export function DashboardView({ deals, onOpen, allDeals }: DashboardViewProps) {
  const stageData = useMemo(() => {
    return STAGE_ORDER.map((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage);
      return {
        name: STAGE_META[stage].label,
        stage,
        count: stageDeals.length,
        value: stageDeals.reduce((sum, d) => sum + d.dealSize, 0),
        fill: STAGE_CHART_COLORS[stage],
      };
    });
  }, [deals]);

  const winLossData = useMemo(() => {
    const won = deals.filter((d) => d.stage === 'won').length;
    const lost = deals.filter((d) => d.stage === 'lost').length;
    return [
      { name: 'Won', value: won, fill: '#10b981' },
      { name: 'Lost', value: lost, fill: '#f43f5e' },
    ];
  }, [deals]);

  const revenueTrendData = useMemo(() => {
    const wonDeals = deals
      .filter((d) => d.stage === 'won')
      .sort(
        (a, b) =>
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
      );

    const monthly: Record<string, number> = {};
    wonDeals.forEach((d) => {
      const date = new Date(d.updatedAt);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthly[key] = (monthly[key] || 0) + d.dealSize;
    });

    return Object.entries(monthly)
      .map(([key, value]) => {
        const [year, month] = key.split('-');
        const date = new Date(parseInt(year), parseInt(month) - 1);
        return {
          month: date.toLocaleDateString('en-US', { month: 'short' }),
          revenue: value,
        };
      })
      .slice(-6);
  }, [deals]);

  const topDeals = useMemo(() => {
    return [...deals]
      .filter((d) => d.stage !== 'won' && d.stage !== 'lost')
      .sort((a, b) => b.dealSize - a.dealSize)
      .slice(0, 5);
  }, [deals]);

  // Win/Loss reasons breakdown
  const winLossReasons = useMemo(() => {
    const wonReasons: Record<string, number> = {};
    const lostReasons: Record<string, number> = {};
    deals.forEach((d) => {
      if (!d.closeReason) return;
      const key = d.closeReason.slice(0, 60);
      if (d.stage === 'won') {
        wonReasons[key] = (wonReasons[key] || 0) + 1;
      } else if (d.stage === 'lost') {
        lostReasons[key] = (lostReasons[key] || 0) + 1;
      }
    });
    return {
      won: Object.entries(wonReasons).sort((a, b) => b[1] - a[1]).slice(0, 5),
      lost: Object.entries(lostReasons).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [deals]);

  // Pipeline funnel: drop-off rates between stages
  const funnelData = useMemo(() => {
    const activeStages = STAGE_ORDER.filter((s) => s !== 'lost');
    let prevCount = 0;
    return activeStages.map((stage, idx) => {
      const count = allDeals.filter((d) => d.stage === stage).length;
      const dropOff = idx === 0 ? 0 : prevCount > 0 ? Math.round((1 - count / prevCount) * 100) : 0;
      prevCount = count;
      return {
        name: STAGE_META[stage].label,
        count,
        dropOff,
        fill: STAGE_CHART_COLORS[stage],
      };
    });
  }, [allDeals]);

  // Average time-to-close for won deals
  const avgTimeToClose = useMemo(() => {
    const wonDeals = allDeals.filter((d) => d.stage === 'won');
    if (wonDeals.length === 0) return null;
    const totalDays = wonDeals.reduce((sum, d) => {
      const created = new Date(d.createdAt).getTime();
      const closed = new Date(d.updatedAt).getTime();
      return sum + Math.max(0, (closed - created) / 86400000);
    }, 0);
    return Math.round(totalDays / wonDeals.length);
  }, [allDeals]);

  // Deals closing this month
  const closingThisMonth = useMemo(() => {
    const now = new Date();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return allDeals
      .filter(
        (d) =>
          d.expectedCloseDate &&
          d.stage !== 'won' &&
          d.stage !== 'lost' &&
          new Date(d.expectedCloseDate) <= monthEnd
      )
      .sort(
        (a, b) =>
          new Date(a.expectedCloseDate!).getTime() -
          new Date(b.expectedCloseDate!).getTime()
      );
  }, [allDeals]);

  // Recent activity feed (from all deals)
  const recentActivity = useMemo(() => {
    const allActivities = allDeals.flatMap((d) =>
      d.activityLog.map((a) => ({ ...a, deal: d }))
    );
    return allActivities
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 8);
  }, [allDeals]);

  const totalPipeline = stageData
    .filter((s) => s.stage !== 'won' && s.stage !== 'lost')
    .reduce((sum, s) => sum + s.value, 0);
  const wonRevenue = stageData.find((s) => s.stage === 'won')?.value || 0;
  const avgDealSize =
    deals.length > 0
      ? deals.reduce((sum, d) => sum + d.dealSize, 0) / deals.length
      : 0;

  const statCards = [
    {
      label: 'Pipeline Value',
      value: `$${(totalPipeline / 1000).toFixed(1)}k`,
      icon: DollarSign,
      color: 'text-amber-600',
      bg: 'bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Won Revenue',
      value: `$${(wonRevenue / 1000).toFixed(1)}k`,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Avg Deal Size',
      value: `$${(avgDealSize / 1000).toFixed(1)}k`,
      icon: Activity,
      color: 'text-blue-600',
      bg: 'bg-blue-50 dark:bg-blue-950/50',
    },
    {
      label: 'Total Deals',
      value: deals.length.toString(),
      icon: TrendingDown,
      color: 'text-violet-600',
      bg: 'bg-violet-50 dark:bg-violet-950/50',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div
                className={cn(
                  'mb-3 flex h-9 w-9 items-center justify-center rounded-lg',
                  s.bg
                )}
              >
                <Icon className={cn('h-4 w-4', s.color)} />
              </div>
              <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {s.value}
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Pipeline by stage */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pipeline by Stage
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Deal count and value across each pipeline stage
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={stageData} barGap={4}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar
                dataKey="count"
                name="Deals"
                radius={[4, 4, 0, 0]}
                fill="#3b82f6"
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Win/Loss ratio */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Win / Loss Ratio
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Breakdown of closed deals by outcome
          </p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={winLossData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={3}
              >
                {winLossData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ fontSize: '12px', color: '#64748b' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pipeline Funnel + Avg Time to Close */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Pipeline Funnel */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pipeline Funnel
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Deal count and drop-off rate at each stage
          </p>
          <div className="space-y-2">
            {funnelData.map((stage, idx) => (
              <div key={stage.name} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {stage.name}
                </span>
                <div className="relative h-7 flex-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-7 rounded-lg transition-all"
                    style={{
                      width: `${funnelData[0].count > 0 ? (stage.count / funnelData[0].count) * 100 : 0}%`,
                      backgroundColor: stage.fill,
                      minWidth: stage.count > 0 ? '2rem' : '0',
                    }}
                  />
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-white">
                    {stage.count}
                  </span>
                </div>
                {idx > 0 && stage.dropOff > 0 && (
                  <span className="w-12 shrink-0 text-right text-xs text-rose-500">
                    -{stage.dropOff}%
                  </span>
                )}
                {idx > 0 && stage.dropOff <= 0 && (
                  <span className="w-12 shrink-0 text-right text-xs text-emerald-500">
                    +{Math.abs(stage.dropOff)}%
                  </span>
                )}
                {idx === 0 && <span className="w-12 shrink-0" />}
              </div>
            ))}
          </div>
        </div>

        {/* Avg Time to Close */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Avg Time to Close
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            From creation to won
          </p>
          {avgTimeToClose !== null ? (
            <div className="flex flex-col items-center justify-center py-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-950/50">
                <Clock className="h-8 w-8 text-emerald-600" />
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-slate-100">
                {avgTimeToClose}
              </p>
              <p className="text-xs text-slate-500">days average</p>
            </div>
          ) : (
            <div className="flex h-[120px] items-center justify-center text-sm text-slate-400">
              No won deals yet
            </div>
          )}
        </div>
      </div>

      {/* Revenue trend + Top deals */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Revenue trend */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Won Revenue Trend
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Monthly revenue from closed-won deals
          </p>
          {revenueTrendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={revenueTrendData}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`$${v.toLocaleString()}`, 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#revGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-slate-400">
              No won deals yet to show a trend
            </div>
          )}
        </div>

        {/* Top active deals */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Top Active Deals
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Highest-value deals still in progress
          </p>
          <div className="space-y-2">
            {topDeals.length > 0 ? (
              topDeals.map((deal, idx) => {
                const meta = STAGE_META[deal.stage];
                return (
                  <div
                    key={deal.id}
                    onClick={() => onOpen(deal)}
                    className="group flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <span className="w-4 text-center text-xs font-bold text-slate-400">
                      {idx + 1}
                    </span>
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                        getAvatarColor(deal.clientName)
                      )}
                    >
                      {getInitials(deal.clientName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {deal.clientName}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {deal.company || 'No company'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        ${deal.dealSize.toLocaleString()}
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[10px] font-medium',
                          meta.color
                        )}
                      >
                        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
                        {meta.label}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">
                No active deals to display
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Win/Loss Reasons + Closing This Month */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Win/Loss Reasons */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Win / Loss Reasons
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Most common reasons deals close
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-emerald-600">Won</p>
              {winLossReasons.won.length > 0 ? (
                <div className="space-y-1.5">
                  {winLossReasons.won.map(([reason, count]) => (
                    <div key={reason} className="rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-950/30">
                      <p className="text-xs text-slate-700 dark:text-slate-300">{reason}</p>
                      <p className="text-[10px] font-medium text-emerald-600">{count} deal{count > 1 ? 's' : ''}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No win reasons recorded</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-rose-600">Lost</p>
              {winLossReasons.lost.length > 0 ? (
                <div className="space-y-1.5">
                  {winLossReasons.lost.map(([reason, count]) => (
                    <div key={reason} className="rounded-lg bg-rose-50 px-3 py-2 dark:bg-rose-950/30">
                      <p className="text-xs text-slate-700 dark:text-slate-300">{reason}</p>
                      <p className="text-[10px] font-medium text-rose-600">{count} deal{count > 1 ? 's' : ''}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No loss reasons recorded</p>
              )}
            </div>
          </div>
        </div>

        {/* Closing This Month */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Closing This Month
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Deals with expected close dates this month
          </p>
          <div className="space-y-2">
            {closingThisMonth.length > 0 ? (
              closingThisMonth.map((deal) => {
                const meta = STAGE_META[deal.stage];
                const overdue = new Date(deal.expectedCloseDate!).getTime() < Date.now();
                return (
                  <div
                    key={deal.id}
                    onClick={() => onOpen(deal)}
                    className="group flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                        getAvatarColor(deal.clientName)
                      )}
                    >
                      {getInitials(deal.clientName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {deal.clientName}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {deal.company || 'No company'}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        overdue ? 'text-rose-600' : 'text-slate-500 dark:text-slate-400'
                      )}>
                        <CalendarClock className="h-3 w-3" />
                        {new Date(deal.expectedCloseDate!).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                      <span className={cn('text-[10px] font-medium', meta.color)}>
                        {meta.label}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">
                No deals closing this month
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Feed */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h3 className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
          Recent Activity
        </h3>
        <p className="mb-4 text-xs text-slate-400">
          Latest changes across all deals
        </p>
        {recentActivity.length > 0 ? (
          <div className="relative space-y-3 pl-4">
            <div className="absolute left-[7px] top-1 bottom-1 w-px bg-slate-200 dark:bg-slate-700" />
            {recentActivity.map((activity) => (
              <div key={activity.id} className="relative">
                <div className="absolute -left-4 flex h-4 w-4 items-center justify-center rounded-full bg-white dark:bg-slate-900 ring-2 ring-slate-200 dark:ring-slate-700">
                  <History className="h-2.5 w-2.5 text-slate-500" />
                </div>
                <div
                  className="ml-3 flex cursor-pointer items-center gap-2"
                  onClick={() => onOpen(activity.deal)}
                >
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {activity.deal.clientName}
                    </span>
                    {' — '}
                    {activity.description}
                  </p>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {formatRelativeDate(activity.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">
            No recent activity
          </p>
        )}
      </div>
    </div>
  );
}
