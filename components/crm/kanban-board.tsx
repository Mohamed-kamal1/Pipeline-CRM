'use client';

import { useState, useMemo } from 'react';
import { Plus, ArrowDownUp } from 'lucide-react';
import { DealCard } from './deal-card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Deal, Stage, Priority } from '@/lib/types';
import { STAGE_META, STAGE_ORDER, PRIORITY_RANK } from '@/lib/types';

type ColumnSort = 'value' | 'priority' | 'recent';

const SORT_LABELS: Record<ColumnSort, string> = {
  value: 'Deal Value',
  priority: 'Priority',
  recent: 'Recent Activity',
};

interface KanbanBoardProps {
  deals: Deal[];
  onOpen: (deal: Deal) => void;
  onMove: (id: string, stage: Stage) => void;
  onDelete: (id: string) => void;
  onAddDeal: (stage: Stage) => void;
}

export function KanbanBoard({
  deals,
  onOpen,
  onMove,
  onDelete,
  onAddDeal,
}: KanbanBoardProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<Stage | null>(null);
  const [columnSorts, setColumnSorts] = useState<Record<string, ColumnSort>>({
    lead: 'recent',
    contacted: 'recent',
    proposal: 'recent',
    won: 'recent',
    lost: 'recent',
  });

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverStage(null);
  };

  const handleDrop = (e: React.DragEvent, stage: Stage) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedId;
    if (id) {
      onMove(id, stage);
    }
    setDraggedId(null);
    setDragOverStage(null);
  };

  const sortDeals = (stageDeals: Deal[], sort: ColumnSort): Deal[] => {
    const arr = [...stageDeals];
    switch (sort) {
      case 'value':
        arr.sort((a, b) => b.dealSize - a.dealSize);
        break;
      case 'priority':
        arr.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority]);
        break;
      case 'recent':
        arr.sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
        break;
    }
    return arr;
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 kanban-scroll">
      {STAGE_ORDER.map((stage) => {
        const stageDeals = deals.filter((d) => d.stage === stage);
        const meta = STAGE_META[stage];
        const total = stageDeals.reduce((sum, d) => sum + d.dealSize, 0);
        const currentSort = columnSorts[stage] || 'recent';
        const sortedDeals = sortDeals(stageDeals, currentSort);

        return (
          <div
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverStage(stage);
            }}
            onDragLeave={() => {
              if (dragOverStage === stage) setDragOverStage(null);
            }}
            onDrop={(e) => handleDrop(e, stage)}
            className={cn(
              'flex w-[300px] shrink-0 flex-col rounded-xl border bg-slate-50/60 transition-colors dark:bg-slate-900/40',
              dragOverStage === stage
                ? 'border-blue-400 bg-blue-50/50 dark:bg-blue-950/30'
                : 'border-border'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <span className={cn('h-2.5 w-2.5 rounded-full', meta.dot)} />
                <h3 className={cn('text-sm font-semibold', meta.color)}>
                  {meta.label}
                </h3>
                <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700/70 dark:text-slate-300">
                  {stageDeals.length}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
                      title={`Sort by ${SORT_LABELS[currentSort]}`}
                    >
                      <ArrowDownUp className="h-3.5 w-3.5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenuLabel>Sort by</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {(Object.keys(SORT_LABELS) as ColumnSort[]).map((s) => (
                      <DropdownMenuItem
                        key={s}
                        onClick={() =>
                          setColumnSorts((prev) => ({ ...prev, [stage]: s }))
                        }
                        className={cn(
                          'flex items-center justify-between',
                          currentSort === s && 'font-semibold'
                        )}
                      >
                        {SORT_LABELS[s]}
                        {currentSort === s && (
                          <span className="text-xs text-blue-500">●</span>
                        )}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <button
                  onClick={() => onAddDeal(stage)}
                  className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
                  title={`Add deal to ${meta.label}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {total > 0 && (
              <div className="px-4 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                ${(total / 1000).toFixed(0)}k total
              </div>
            )}

            <div className="flex flex-col gap-2.5 px-3 pb-3">
              {sortedDeals.map((deal) => (
                <DealCard
                  key={deal.id}
                  deal={deal}
                  onOpen={onOpen}
                  onMove={onMove}
                  onDelete={onDelete}
                  isDragging={draggedId === deal.id}
                  onDragStart={handleDragStart}
                  onDragEnd={handleDragEnd}
                />
              ))}

              {stageDeals.length === 0 && (
                <div
                  className={cn(
                    'flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-8 text-center transition-colors',
                    dragOverStage === stage
                      ? 'border-blue-400 text-blue-500'
                      : 'border-slate-200 text-slate-400 dark:border-slate-700 dark:text-slate-500'
                  )}
                >
                  <p className="text-xs">Drop deals here</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
