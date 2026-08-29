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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Deal, Stage, Priority } from '@/lib/types';
import { STAGE_META, STAGE_ORDER } from '@/lib/types';
import { generateId } from '@/lib/storage';

interface AddDealDialogProps {
  open: boolean;
  onClose: () => void;
  onAdd: (deal: Deal) => void;
  defaultStage?: Stage;
}

export function AddDealDialog({
  open,
  onClose,
  onAdd,
  defaultStage,
}: AddDealDialogProps) {
  const [form, setForm] = useState({
    clientName: '',
    company: '',
    email: '',
    phone: '',
    dealSize: '',
    expectedCloseDate: '',
    stage: 'lead' as Stage,
    priority: 'medium' as Priority,
  });

  useEffect(() => {
    if (open && defaultStage) {
      setForm((f) => ({ ...f, stage: defaultStage }));
    }
  }, [open, defaultStage]);

  const handleSubmit = () => {
    if (!form.clientName.trim()) return;
    const now = new Date().toISOString();
    const deal: Deal = {
      id: generateId(),
      clientName: form.clientName.trim(),
      company: form.company.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      dealSize: parseFloat(form.dealSize) || 0,
      stage: form.stage,
      priority: form.priority,
      tags: [],
      notes: [],
      activityLog: [],
      expectedCloseDate: form.expectedCloseDate
        ? new Date(form.expectedCloseDate).toISOString()
        : undefined,
      createdAt: now,
      updatedAt: now,
    };
    onAdd(deal);
    setForm({
      clientName: '',
      company: '',
      email: '',
      phone: '',
      dealSize: '',
      expectedCloseDate: '',
      stage: 'lead',
      priority: 'medium',
    });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Deal</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Client Name <span className="text-rose-500">*</span>
            </label>
            <Input
              value={form.clientName}
              onChange={(e) =>
                setForm((f) => ({ ...f, clientName: e.target.value }))
              }
              placeholder="Full name"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit();
              }}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Company
            </label>
            <Input
              value={form.company}
              onChange={(e) =>
                setForm((f) => ({ ...f, company: e.target.value }))
              }
              placeholder="Company name"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Email
              </label>
              <Input
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Phone
              </label>
              <Input
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
                placeholder="+1 (555) 000-0000"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Deal Size ($)
              </label>
              <Input
                type="number"
                value={form.dealSize}
                onChange={(e) =>
                  setForm((f) => ({ ...f, dealSize: e.target.value }))
                }
                placeholder="0"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Expected Close
              </label>
              <Input
                type="date"
                value={form.expectedCloseDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, expectedCloseDate: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Stage
              </label>
              <Select
                value={form.stage}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, stage: v as Stage }))
                }
              >
                <SelectTrigger className="h-10">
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
              <label className="mb-1 block text-xs font-medium text-slate-500">
                Priority
              </label>
              <Select
                value={form.priority}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, priority: v as Priority }))
                }
              >
                <SelectTrigger className="h-10">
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!form.clientName.trim()}>
            Add Deal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
