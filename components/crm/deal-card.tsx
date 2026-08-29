'use client';

import { useState } from 'react';
import {
  Building2,
  MoreVertical,
  DollarSign,
  AlertTriangle,
  Clock,
  CalendarClock,
  MessageSquareQuote,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Deal, Stage, Priority } from '@/lib/types';
import {
  STAGE_META,
  PRIORITY_META,
  STAGE_ORDER,
  getInitials,
  getAvatarColor,
  isStale,
  isOverdue,
  isApproachingDeadline,
  formatCloseDate,
} from '@/lib/types';

interface DealCardProps {
  deal: Deal;
  onOpen: (deal: Deal) => void;
  onMove: (id: string, stage: Stage) => void;
  onDelete: (id: string) => void;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
}

export function DealCard({
  deal,
  onOpen,
  onMove,
  onDelete,
  isDragging,
  onDragStart,
  onDragEnd,
}: DealCardProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const stale = isStale(deal);
  const overdue = isOverdue(deal);
  const approaching = isApproachingDeadline(deal);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, deal.id)}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onClick={() => onOpen(deal)}
      className={cn(
        'group card-enter cursor-grab rounded-lg border border-border bg-card p-3.5 shadow-sm transition-all hover:border-slate-300 hover:shadow-md active:cursor-grabbing',
        isDragging && 'opacity-40',
        isDragOver && 'ring-2 ring-blue-400',
        stale && 'border-amber-200 bg-amber-50/30'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
              getAvatarColor(deal.clientName)
            )}
          >
            {getInitials(deal.clientName)}
          </div>
          <div className="min-w-0">
            <h4 className="truncate text-sm font-semibold text-slate-900">
              {deal.clientName}
            </h4>
            <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <Building2 className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {deal.company || 'No company'}
              </span>
            </div>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.stopPropagation()}
              className="rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-slate-100 hover:text-slate-600 group-hover:opacity-100"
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
            {STAGE_ORDER.filter((s) => s !== deal.stage).map((s) => (
              <DropdownMenuItem key={s} onClick={() => onMove(deal.id, s)}>
                Move to {STAGE_META[s].label}
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem
              onClick={() => onDelete(deal.id)}
              className="text-rose-600 focus:text-rose-600"
            >
              Delete deal
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1 text-sm font-semibold text-slate-700">
          <DollarSign className="h-3.5 w-3.5 text-slate-400" />
          {deal.dealSize.toLocaleString()}
        </div>
        <Badge
          variant="outline"
          className={cn('text-[10px]', PRIORITY_META[deal.priority].className)}
        >
          {PRIORITY_META[deal.priority].label}
        </Badge>
      </div>

      {/* Warning badges row */}
      {(stale || overdue || approaching) && (
        <div className="mt-2 flex flex-wrap gap-1">
          {stale && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
              <AlertTriangle className="h-2.5 w-2.5" />
              Stale
            </span>
          )}
          {overdue && (
            <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
              <CalendarClock className="h-2.5 w-2.5" />
              Overdue
            </span>
          )}
          {approaching && (
            <span className="inline-flex items-center gap-1 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
              <CalendarClock className="h-2.5 w-2.5" />
              Due soon
            </span>
          )}
        </div>
      )}

      {/* Close date or close reason */}
      {deal.expectedCloseDate && deal.stage !== 'won' && deal.stage !== 'lost' && (
        <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
          <Clock className="h-3 w-3" />
          Close by {formatCloseDate(deal.expectedCloseDate)}
        </div>
      )}

      {deal.closeReason && (deal.stage === 'won' || deal.stage === 'lost') && (
        <div
          className={cn(
            'mt-2 flex items-start gap-1.5 rounded-md px-2 py-1.5 text-[11px]',
            deal.stage === 'won'
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          )}
        >
          <MessageSquareQuote className="mt-0.5 h-3 w-3 shrink-0" />
          <span className="line-clamp-2">{deal.closeReason}</span>
        </div>
      )}

      {deal.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {deal.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center border-t border-slate-100 pt-2 text-[10px] text-slate-400">
        <span className="ml-auto">
          {deal.notes.length} {deal.notes.length === 1 ? 'note' : 'notes'}
        </span>
      </div>
    </div>
  );
}

export type { Deal, Stage, Priority };
