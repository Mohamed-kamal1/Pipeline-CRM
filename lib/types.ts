export type Stage = 'lead' | 'contacted' | 'proposal' | 'won' | 'lost';

export type Priority = 'low' | 'medium' | 'high';

export interface Note {
  id: string;
  text: string;
  createdAt: string;
}

export type ActivityType =
  | 'created'
  | 'stage_changed'
  | 'field_updated'
  | 'note_added'
  | 'tag_added'
  | 'tag_removed'
  | 'priority_changed'
  | 'deal_size_changed'
  | 'close_date_set'
  | 'reason_set';

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  description: string;
  createdAt: string;
  fromValue?: string;
  toValue?: string;
}

export interface Deal {
  id: string;
  clientName: string;
  company: string;
  email: string;
  phone: string;
  dealSize: number;
  stage: Stage;
  priority: Priority;
  tags: string[];
  notes: Note[];
  activityLog: ActivityEntry[];
  expectedCloseDate?: string;
  closeReason?: string;
  lastContactedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CRMData {
  deals: Deal[];
  version: number;
}

export const STAGE_META: Record<
  Stage,
  { label: string; color: string; dot: string; accent: string }
> = {
  lead: {
    label: 'Lead',
    color: 'text-slate-600',
    dot: 'bg-slate-400',
    accent: 'bg-slate-100',
  },
  contacted: {
    label: 'Contacted',
    color: 'text-blue-600',
    dot: 'bg-blue-500',
    accent: 'bg-blue-50',
  },
  proposal: {
    label: 'Proposal Sent',
    color: 'text-amber-600',
    dot: 'bg-amber-500',
    accent: 'bg-amber-50',
  },
  won: {
    label: 'Won',
    color: 'text-emerald-600',
    dot: 'bg-emerald-500',
    accent: 'bg-emerald-50',
  },
  lost: {
    label: 'Lost',
    color: 'text-rose-600',
    dot: 'bg-rose-500',
    accent: 'bg-rose-50',
  },
};

export const PRIORITY_META: Record<
  Priority,
  { label: string; className: string }
> = {
  low: {
    label: 'Low',
    className:
      'border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200',
  },
  medium: {
    label: 'Medium',
    className:
      'border-transparent bg-blue-100 text-blue-700 hover:bg-blue-200',
  },
  high: {
    label: 'High',
    className:
      'border-transparent bg-rose-100 text-rose-700 hover:bg-rose-200',
  },
};

export const STAGE_ORDER: Stage[] = [
  'lead',
  'contacted',
  'proposal',
  'won',
  'lost',
];

export type ViewType = 'board' | 'table' | 'dashboard';

export type SortField =
  | 'clientName'
  | 'company'
  | 'dealSize'
  | 'priority'
  | 'stage'
  | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export const PRIORITY_RANK: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-cyan-100 text-cyan-700',
  'bg-orange-100 text-orange-700',
  'bg-teal-100 text-teal-700',
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const STALE_THRESHOLD_DAYS = 7;

export function isStale(deal: Deal): boolean {
  if (deal.stage === 'won' || deal.stage === 'lost') return false;
  const daysSinceUpdate =
    (Date.now() - new Date(deal.updatedAt).getTime()) / 86400000;
  return daysSinceUpdate >= STALE_THRESHOLD_DAYS;
}

export function isOverdue(deal: Deal): boolean {
  if (!deal.expectedCloseDate) return false;
  if (deal.stage === 'won' || deal.stage === 'lost') return false;
  return new Date(deal.expectedCloseDate).getTime() < Date.now();
}

export function isApproachingDeadline(deal: Deal): boolean {
  if (!deal.expectedCloseDate) return false;
  if (deal.stage === 'won' || deal.stage === 'lost') return false;
  const daysUntil = (new Date(deal.expectedCloseDate).getTime() - Date.now()) / 86400000;
  return daysUntil >= 0 && daysUntil <= 3;
}

export function formatCloseDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export function getTimeInStage(deal: Deal): string {
  const stageEntries = deal.activityLog.filter(
    (a) => a.type === 'stage_changed' || a.type === 'created'
  );
  const lastStageEntry = stageEntries.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )[0];
  const since = lastStageEntry?.createdAt || deal.updatedAt;
  const days = Math.floor(
    (Date.now() - new Date(since).getTime()) / 86400000
  );
  if (days === 0) return 'Today';
  if (days === 1) return '1 day';
  if (days < 30) return `${days} days`;
  if (days < 365) return `${Math.floor(days / 30)}mo`;
  return `${Math.floor(days / 365)}y`;
}

export interface SavedView {
  id: string;
  name: string;
  search: string;
  stageFilter: Stage | 'all';
  priorityFilter: Priority | 'all';
}

export const DEFAULT_SAVED_VIEWS: SavedView[] = [
  {
    id: 'stale-deals',
    name: 'Stale Deals',
    search: '',
    stageFilter: 'all',
    priorityFilter: 'all',
  },
  {
    id: 'closing-soon',
    name: 'Closing Soon',
    search: '',
    stageFilter: 'all',
    priorityFilter: 'all',
  },
  {
    id: 'high-priority',
    name: 'High Priority',
    search: '',
    stageFilter: 'all',
    priorityFilter: 'high',
  },
];
