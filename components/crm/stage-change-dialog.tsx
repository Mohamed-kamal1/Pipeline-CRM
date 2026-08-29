'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Trophy, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Stage } from '@/lib/types';
import { STAGE_META } from '@/lib/types';

interface StageChangeDialogProps {
  open: boolean;
  dealId: string | null;
  dealName: string;
  targetStage: Stage;
  onClose: () => void;
  onConfirm: (id: string, stage: Stage, reason: string) => void;
}

export function StageChangeDialog({
  open,
  dealId,
  dealName,
  targetStage,
  onClose,
  onConfirm,
}: StageChangeDialogProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  if (!dealId) return null;

  const isWon = targetStage === 'won';
  const meta = STAGE_META[targetStage];
  const Icon = isWon ? Trophy : XCircle;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-lg',
                isWon ? 'bg-emerald-50' : 'bg-rose-50'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4',
                  isWon ? 'text-emerald-600' : 'text-rose-600'
                )}
              />
            </div>
            Move to {meta.label}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            You&rsquo;re moving{' '}
            <span className="font-semibold text-slate-900">{dealName}</span>{' '}
            to {meta.label}. Add a reason to help track why deals close.
          </p>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isWon
                ? 'What helped win this deal? (e.g. strong product fit, great demo, competitive pricing)'
                : 'Why was this deal lost? (e.g. price, competitor, timing, budget)'
            }
            className="min-h-[80px] resize-none"
            autoFocus
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(dealId, targetStage, reason.trim())}
            className={
              isWon
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }
          >
            Confirm & Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
