'use client';

import { useState } from 'react';
import {
  Building2,
  Mail,
  Phone,
  Calendar,
  Trash2,
  Plus,
  Clock,
  CalendarClock,
  GitBranch,
  History,
  MessageSquare,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Deal, Stage, Priority, ActivityEntry } from '@/lib/types';
import {
  STAGE_META,
  PRIORITY_META,
  STAGE_ORDER,
  isStale,
  isOverdue,
  isApproachingDeadline,
  formatCloseDate,
  formatRelativeDate,
  getTimeInStage,
} from '@/lib/types';
import { generateId } from '@/lib/storage';

interface DealModalProps {
  deal: Deal | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (deal: Deal) => void;
  onDelete: (id: string) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const ACTIVITY_ICONS: Record<ActivityEntry['type'], typeof GitBranch> = {
  created: Calendar,
  stage_changed: GitBranch,
  field_updated: History,
  note_added: MessageSquare,
  tag_added: Plus,
  tag_removed: Trash2,
  priority_changed: History,
  deal_size_changed: History,
  close_date_set: CalendarClock,
  reason_set: MessageSquare,
};

function createActivity(
  type: ActivityEntry['type'],
  description: string,
  fromValue?: string,
  toValue?: string
): ActivityEntry {
  return {
    id: generateId(),
    type,
    description,
    createdAt: new Date().toISOString(),
    fromValue,
    toValue,
  };
}

export function DealModal({
  deal,
  open,
  onClose,
  onUpdate,
  onDelete,
}: DealModalProps) {
  const [newNote, setNewNote] = useState('');
  const [tagInput, setTagInput] = useState('');

  if (!deal) return null;

  const updateField = <K extends keyof Deal>(field: K, value: Deal[K]) => {
    const oldDeal = deal;
    const activities: ActivityEntry[] = [];
    const now = new Date().toISOString();

    if (field === 'stage' && oldDeal.stage !== value) {
      activities.push(
        createActivity('stage_changed', `Moved to ${STAGE_META[value as Stage].label}`, oldDeal.stage, value as string)
      );
    } else if (field === 'priority' && oldDeal.priority !== value) {
      activities.push(
        createActivity('priority_changed', `Priority changed to ${value}`, oldDeal.priority, value as string)
      );
    } else if (field === 'dealSize' && oldDeal.dealSize !== value) {
      activities.push(
        createActivity('deal_size_changed', `Deal size changed to $${(value as number).toLocaleString()}`, String(oldDeal.dealSize), String(value))
      );
    } else if (field === 'expectedCloseDate') {
      activities.push(
        createActivity('close_date_set', value ? 'Close date set' : 'Close date removed', oldDeal.expectedCloseDate, value as string | undefined)
      );
    } else if (field === 'closeReason' && oldDeal.closeReason !== value) {
      activities.push(
        createActivity('reason_set', deal.stage === 'won' ? 'Win reason updated' : 'Loss reason updated', oldDeal.closeReason, (value as string) || undefined)
      );
    }

    onUpdate({
      ...deal,
      [field]: value,
      updatedAt: now,
      activityLog: [...deal.activityLog, ...activities],
    });
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    const note = {
      id: generateId(),
      text: newNote.trim(),
      createdAt: new Date().toISOString(),
    };
    const activity = createActivity('note_added', `Note added: ${newNote.trim().slice(0, 50)}${newNote.trim().length > 50 ? '...' : ''}`);
    onUpdate({
      ...deal,
      notes: [...deal.notes, note],
      lastContactedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      activityLog: [...deal.activityLog, activity],
    });
    setNewNote('');
  };

  const deleteNote = (noteId: string) => {
    onUpdate({
      ...deal,
      notes: deal.notes.filter((n) => n.id !== noteId),
      updatedAt: new Date().toISOString(),
    });
  };

  const addTag = () => {
    const tag = tagInput.trim();
    if (!tag || deal.tags.includes(tag)) {
      setTagInput('');
      return;
    }
    const activity = createActivity('tag_added', `Tag added: ${tag}`);
    onUpdate({
      ...deal,
      tags: [...deal.tags, tag],
      updatedAt: new Date().toISOString(),
      activityLog: [...deal.activityLog, activity],
    });
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    const activity = createActivity('tag_removed', `Tag removed: ${tag}`);
    onUpdate({
      ...deal,
      tags: deal.tags.filter((t) => t !== tag),
      updatedAt: new Date().toISOString(),
      activityLog: [...deal.activityLog, activity],
    });
  };

  const sortedNotes = [...deal.notes].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const sortedActivities = [...deal.activityLog].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const timeInStage = getTimeInStage(deal);
  const lastContacted = deal.lastContactedAt
    ? formatRelativeDate(deal.lastContactedAt)
    : 'Never';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="text-xl">{deal.clientName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Time-in-stage + last contacted badges */}
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5" />
              In {STAGE_META[deal.stage].label} for {timeInStage}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <MessageSquare className="h-3.5 w-3.5" />
              Last contacted: {lastContacted}
            </span>
          </div>

          {/* Stage + Priority controls */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Stage
              </label>
              <Select
                value={deal.stage}
                onValueChange={(v) => updateField('stage', v as Stage)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGE_ORDER.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STAGE_META[s].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Priority
              </label>
              <Select
                value={deal.priority}
                onValueChange={(v) => updateField('priority', v as Priority)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Deal size + Expected close date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Deal Size ($)
              </label>
              <Input
                type="number"
                value={deal.dealSize}
                onChange={(e) =>
                  updateField('dealSize', parseFloat(e.target.value) || 0)
                }
                className="h-9"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Expected Close Date
              </label>
              <Input
                type="date"
                value={
                  deal.expectedCloseDate
                    ? deal.expectedCloseDate.slice(0, 10)
                    : ''
                }
                onChange={(e) =>
                  updateField(
                    'expectedCloseDate',
                    e.target.value
                      ? new Date(e.target.value).toISOString()
                      : undefined
                  )
                }
                className="h-9"
              />
            </div>
          </div>

          {/* Deadline warnings */}
          {(isStale(deal) || isOverdue(deal) || isApproachingDeadline(deal)) && (
            <div className="flex flex-wrap gap-2">
              {isStale(deal) && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                  <Clock className="h-3.5 w-3.5" />
                  No updates in 7+ days
                </span>
              )}
              {isOverdue(deal) && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 dark:bg-rose-950/50 dark:text-rose-400">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Past expected close date
                </span>
              )}
              {isApproachingDeadline(deal) && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-medium text-orange-700 dark:bg-orange-950/50 dark:text-orange-400">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Closing within 3 days
                </span>
              )}
            </div>
          )}

          {/* Close reason for won/lost deals */}
          {(deal.stage === 'won' || deal.stage === 'lost') && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                {deal.stage === 'won' ? 'Win Reason' : 'Loss Reason'}
              </label>
              <Textarea
                value={deal.closeReason || ''}
                onChange={(e) =>
                  updateField('closeReason', e.target.value || undefined)
                }
                placeholder={
                  deal.stage === 'won'
                    ? 'What helped win this deal?'
                    : 'Why was this deal lost?'
                }
                className={cn(
                  'min-h-[60px] resize-none',
                  deal.stage === 'won'
                    ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-800 dark:bg-emerald-950/30'
                    : 'border-rose-200 bg-rose-50/30 dark:border-rose-800 dark:bg-rose-950/30'
                )}
              />
            </div>
          )}

          {/* Contact info */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Company
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={deal.company}
                  onChange={(e) => updateField('company', e.target.value)}
                  className="h-9 pl-9"
                  placeholder="Company name"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={deal.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="h-9 pl-9"
                  placeholder="email@example.com"
                />
                {deal.email && (
                  <a
                    href={`mailto:${deal.email}`}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-700"
                    title="Send email"
                  >
                    <Mail className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Phone
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={deal.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  className="h-9 pl-9"
                  placeholder="+1 (555) 000-0000"
                />
                {deal.phone && (
                  <a
                    href={`tel:${deal.phone.replace(/[^0-9+]/g, '')}`}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-500 hover:text-blue-700"
                    title="Call"
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500">
                Client Name
              </label>
              <Input
                value={deal.clientName}
                onChange={(e) => updateField('clientName', e.target.value)}
                className="h-9"
                placeholder="Full name"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500">
              Tags
            </label>
            <div className="flex flex-wrap gap-1.5">
              {deal.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="cursor-pointer gap-1 text-xs"
                  onClick={() => removeTag(tag)}
                >
                  {tag}
                  <span className="text-slate-400 hover:text-rose-500">&times;</span>
                </Badge>
              ))}
              {deal.tags.length === 0 && (
                <span className="text-xs text-slate-400">No tags yet</span>
              )}
            </div>
            <div className="mt-2 flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="h-9"
                placeholder="Add a tag and press Enter"
              />
              <Button size="sm" variant="outline" onClick={addTag}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Notes / Communication Log */}
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              Communication History
            </label>
            <div className="flex gap-2">
              <Textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a note, call summary, or update..."
                className="min-h-[60px] resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    addNote();
                  }
                }}
              />
              <Button size="sm" onClick={addNote} disabled={!newNote.trim()}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-3 space-y-2">
              {sortedNotes.length === 0 && (
                <p className="py-4 text-center text-xs text-slate-400">
                  No notes yet. Add your first interaction above.
                </p>
              )}
              {sortedNotes.map((note) => (
                <div
                  key={note.id}
                  className="group rounded-lg border border-border bg-slate-50/50 p-3 dark:bg-slate-800/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-slate-700 dark:text-slate-300">{note.text}</p>
                    <button
                      onClick={() => deleteNote(note.id)}
                      className="shrink-0 text-slate-300 opacity-0 transition-opacity hover:text-rose-500 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3 w-3" />
                    {formatDate(note.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Timeline */}
          {sortedActivities.length > 0 && (
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-500">
                Activity Timeline
              </label>
              <div className="relative space-y-3 pl-4">
                <div className="absolute left-[7px] top-1 bottom-1 w-px bg-slate-200 dark:bg-slate-700" />
                {sortedActivities.slice(0, 20).map((activity) => {
                  const Icon = ACTIVITY_ICONS[activity.type] || History;
                  return (
                    <div key={activity.id} className="relative">
                      <div className="absolute -left-4 flex h-4 w-4 items-center justify-center rounded-full bg-white dark:bg-slate-900 ring-2 ring-slate-200 dark:ring-slate-700">
                        <Icon className="h-2.5 w-2.5 text-slate-500" />
                      </div>
                      <div className="ml-3">
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {activity.description}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {formatRelativeDate(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border pt-4">
            <div className="flex items-center gap-1 text-xs text-slate-400">
              <Calendar className="h-3 w-3" />
              Created {formatDate(deal.createdAt)}
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                onDelete(deal.id);
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Delete Deal
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
