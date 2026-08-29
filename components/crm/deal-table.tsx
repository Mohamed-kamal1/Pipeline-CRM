'use client';

import { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreVertical,
  Mail,
  Phone,
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Deal, Stage, Priority, SortField, SortDirection } from '@/lib/types';
import {
  STAGE_META,
  STAGE_ORDER,
  PRIORITY_META,
  PRIORITY_RANK,
  getInitials,
  getAvatarColor,
  isStale,
  isOverdue,
  isApproachingDeadline,
  formatCloseDate,
  formatRelativeDate,
} from '@/lib/types';
import { AlertTriangle, CalendarClock, X, Trash2, ArrowRightCircle } from 'lucide-react';

interface DealTableProps {
  deals: Deal[];
  onOpen: (deal: Deal) => void;
  onMove: (id: string, stage: Stage) => void;
  onDelete: (id: string) => void;
  bulkSelectedIds: Set<string>;
  onBulkToggle: (id: string) => void;
  onBulkToggleAll: (allIds: string[]) => void;
  onBulkMove: (stage: Stage) => void;
  onBulkPriority: (priority: Priority) => void;
  onBulkDelete: () => void;
}

interface SortConfig {
  field: SortField;
  direction: SortDirection;
}

export function DealTable({
  deals,
  onOpen,
  onMove,
  onDelete,
  bulkSelectedIds,
  onBulkToggle,
  onBulkToggleAll,
  onBulkMove,
  onBulkPriority,
  onBulkDelete,
}: DealTableProps) {
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    field: 'updatedAt',
    direction: 'desc',
  });

  const sortedDeals = useMemo(() => {
    const arr = [...deals];
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortConfig.field) {
        case 'clientName':
          cmp = a.clientName.localeCompare(b.clientName);
          break;
        case 'company':
          cmp = (a.company || '').localeCompare(b.company || '');
          break;
        case 'dealSize':
          cmp = a.dealSize - b.dealSize;
          break;
        case 'priority':
          cmp = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
          break;
        case 'stage':
          cmp = STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage);
          break;
        case 'updatedAt':
          cmp =
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
      }
      return sortConfig.direction === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [deals, sortConfig]);

  const toggleSort = (field: SortField) => {
    setSortConfig((prev) => {
      if (prev.field === field) {
        return { field, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { field, direction: 'desc' };
    });
  };

  const getSortIcon = (field: SortField) => {
    if (sortConfig.field !== field) {
      return <ArrowUpDown className="h-3 w-3 opacity-40" />;
    }
    return sortConfig.direction === 'asc' ? (
      <ArrowUp className="h-3 w-3" />
    ) : (
      <ArrowDown className="h-3 w-3" />
    );
  };

  const columns: { key: SortField; label: string; sortable: boolean }[] = [
    { key: 'clientName', label: 'Client', sortable: true },
    { key: 'company', label: 'Company', sortable: true },
    { key: 'dealSize', label: 'Deal Size', sortable: true },
    { key: 'stage', label: 'Stage', sortable: true },
    { key: 'priority', label: 'Priority', sortable: true },
    { key: 'updatedAt', label: 'Last Updated', sortable: true },
  ];

  const allIds = sortedDeals.map((d) => d.id);
  const allSelected = bulkSelectedIds.size === allIds.length && allIds.length > 0;
  const someSelected = bulkSelectedIds.size > 0 && !allSelected;

  if (deals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">No deals found</p>
        <p className="mt-1 text-xs text-slate-400">
          Try adjusting your filters or add a new deal
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Bulk action bar */}
      {bulkSelectedIds.size > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 dark:border-blue-800 dark:bg-blue-950/30">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-blue-700 dark:text-blue-400">
              {bulkSelectedIds.size} deal{bulkSelectedIds.size > 1 ? 's' : ''} selected
            </span>
            <button
              onClick={() => onBulkToggleAll([])}
              className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Clear selection
            </button>
          </div>
          <div className="flex items-center gap-2">
            {/* Bulk move */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  <ArrowRightCircle className="mr-1.5 h-3.5 w-3.5" />
                  Move to
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Move to stage</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {STAGE_ORDER.filter((s) => s !== 'won' && s !== 'lost').map((s) => (
                  <DropdownMenuItem key={s} onClick={() => onBulkMove(s)}>
                    {STAGE_META[s].label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-amber-600"
                  onClick={() => alert('Move deals to Won or Lost individually to record a reason.')}
                >
                  Won (individual only)
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-amber-600"
                  onClick={() => alert('Move deals to Won or Lost individually to record a reason.')}
                >
                  Lost (individual only)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Bulk priority */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  Set priority
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onBulkPriority('high')}>
                  High
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onBulkPriority('medium')}>
                  Medium
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onBulkPriority('low')}>
                  Low
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Bulk delete */}
            <Button
              variant="destructive"
              size="sm"
              className="h-8"
              onClick={onBulkDelete}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 dark:bg-slate-800/50 dark:hover:bg-slate-800/50">
              {/* Checkbox column */}
              <TableHead className="h-11 w-10">
                <Checkbox
                  checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                  onCheckedChange={() => onBulkToggleAll(allIds)}
                />
              </TableHead>
              {columns.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn(
                    'h-11 text-xs font-semibold uppercase tracking-wide text-slate-500',
                    col.sortable && 'cursor-pointer select-none'
                  )}
                  onClick={() => col.sortable && toggleSort(col.key)}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {col.label}
                    {col.sortable && getSortIcon(col.key)}
                  </span>
                </TableHead>
              ))}
              <TableHead className="h-11 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Close Date
              </TableHead>
              <TableHead className="h-11 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tags
              </TableHead>
              <TableHead className="h-11 w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedDeals.map((deal) => {
              const meta = STAGE_META[deal.stage];
              const isSelected = bulkSelectedIds.has(deal.id);
              return (
                <TableRow
                  key={deal.id}
                  onClick={() => onOpen(deal)}
                  className={cn(
                    'cursor-pointer',
                    isSelected && 'bg-blue-50/50 dark:bg-blue-950/20'
                  )}
                >
                  <TableCell onClick={(e) => { e.stopPropagation(); onBulkToggle(deal.id); }}>
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onBulkToggle(deal.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                          getAvatarColor(deal.clientName)
                        )}
                      >
                        {getInitials(deal.clientName)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {deal.clientName}
                        </p>
                        <div className="flex items-center gap-1">
                          {deal.email && (
                            <a
                              href={`mailto:${deal.email}`}
                              onClick={(e) => e.stopPropagation()}
                              className="truncate text-xs text-blue-500 hover:text-blue-700"
                            >
                              {deal.email}
                            </a>
                          )}
                          {!deal.email && (
                            <p className="truncate text-xs text-slate-400">No email</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-slate-600 dark:text-slate-300">
                      {deal.company || '—'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      ${deal.dealSize.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn('h-2 w-2 rounded-full', meta.dot)} />
                      <span className={cn('text-sm font-medium', meta.color)}>
                        {meta.label}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={cn(
                        'text-[10px]',
                        PRIORITY_META[deal.priority].className
                      )}
                    >
                      {PRIORITY_META[deal.priority].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatRelativeDate(deal.updatedAt)}
                    </span>
                    {(isStale(deal) || isOverdue(deal) || isApproachingDeadline(deal)) && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {isStale(deal) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                            <AlertTriangle className="h-2 w-2" />
                            Stale
                          </span>
                        )}
                        {isOverdue(deal) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1 py-0.5 text-[9px] font-medium text-rose-700 dark:bg-rose-900/40 dark:text-rose-400">
                            <CalendarClock className="h-2 w-2" />
                            Overdue
                          </span>
                        )}
                        {isApproachingDeadline(deal) && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-orange-100 px-1 py-0.5 text-[9px] font-medium text-orange-700 dark:bg-orange-900/40 dark:text-orange-400">
                            <CalendarClock className="h-2 w-2" />
                            Due soon
                          </span>
                        )}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {deal.expectedCloseDate && deal.stage !== 'won' && deal.stage !== 'lost' ? (
                      <span className={cn(
                        'text-xs',
                        isOverdue(deal) ? 'font-medium text-rose-600' : 'text-slate-500 dark:text-slate-400'
                      )}>
                        {formatCloseDate(deal.expectedCloseDate)}
                      </span>
                    ) : deal.closeReason && (deal.stage === 'won' || deal.stage === 'lost') ? (
                      <span className={cn(
                        'text-xs',
                        deal.stage === 'won' ? 'text-emerald-600' : 'text-rose-600'
                      )}>
                        {deal.closeReason.slice(0, 30)}
                        {deal.closeReason.length > 30 ? '...' : ''}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {deal.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                      {deal.tags.length > 2 && (
                        <span className="text-[10px] text-slate-400">
                          +{deal.tags.length - 2}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        onClick={(e) => e.stopPropagation()}
                        align="end"
                      >
                        <DropdownMenuItem onClick={() => onOpen(deal)}>
                          View details
                        </DropdownMenuItem>
                        {deal.email && (
                          <DropdownMenuItem asChild>
                            <a href={`mailto:${deal.email}`} className="flex items-center gap-2">
                              <Mail className="h-3.5 w-3.5" />
                              Email
                            </a>
                          </DropdownMenuItem>
                        )}
                        {deal.phone && (
                          <DropdownMenuItem asChild>
                            <a href={`tel:${deal.phone.replace(/[^0-9+]/g, '')}`} className="flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5" />
                              Call
                            </a>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {STAGE_ORDER.filter((s) => s !== deal.stage).map((s) => (
                          <DropdownMenuItem
                            key={s}
                            onClick={() => onMove(deal.id, s)}
                          >
                            Move to {STAGE_META[s].label}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDelete(deal.id)}
                          className="text-rose-600 focus:text-rose-600"
                        >
                          Delete deal
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
