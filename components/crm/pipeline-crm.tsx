'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { KanbanBoard } from './kanban-board';
import { DealTable } from './deal-table';
import { DashboardView } from './dashboard-view';
import { MetricsBar } from './metrics-bar';
import { DealModal } from './deal-modal';
import { AddDealDialog } from './add-deal-dialog';
import { StageChangeDialog } from './stage-change-dialog';
import { DeleteConfirmDialog } from './delete-confirm-dialog';
import { ThemeToggle } from './theme-toggle';
import { Toolbar } from './toolbar';
import type { Deal, Stage, Priority, CRMData, ViewType, ActivityEntry, SavedView } from '@/lib/types';
import { STAGE_META, DEFAULT_SAVED_VIEWS, isStale, isApproachingDeadline, isOverdue } from '@/lib/types';
import { loadData, saveData, exportJSON, exportCSV, parseImport } from '@/lib/storage';
import { sampleDeals } from '@/lib/sample-data';
import { generateId } from '@/lib/storage';
import { Boxes } from 'lucide-react';

const SAVED_VIEWS_KEY = 'crm_saved_views';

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

export function PipelineCRM() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<Stage | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addDefaultStage, setAddDefaultStage] = useState<Stage | undefined>();
  const [view, setView] = useState<ViewType>('board');
  const [stageChange, setStageChange] = useState<{
    dealId: string;
    dealName: string;
    targetStage: Stage;
  } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    dealId: string;
    dealName: string;
  } | null>(null);
  const [savedViews, setSavedViews] = useState<SavedView[]>(DEFAULT_SAVED_VIEWS);
  const [bulkSelectedIds, setBulkSelectedIds] = useState<Set<string>>(new Set());
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const data = loadData();
    setDeals(data.deals);
    setHydrated(true);
    try {
      const stored = localStorage.getItem(SAVED_VIEWS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SavedView[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedViews(parsed);
        }
      }
    } catch { /* ignore */ }
  }, []);

  // Persist whenever deals change (after hydration)
  useEffect(() => {
    if (!hydrated) return;
    const data: CRMData = { deals, version: 1 };
    saveData(data);
  }, [deals, hydrated]);

  // Persist saved views
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(savedViews));
    } catch { /* ignore */ }
  }, [savedViews, hydrated]);

  // Keep the selected deal in sync with updates
  useEffect(() => {
    if (selectedDeal) {
      const updated = deals.find((d) => d.id === selectedDeal.id);
      if (updated && updated !== selectedDeal) {
        setSelectedDeal(updated);
      }
    }
  }, [deals, selectedDeal]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.tagName === 'SELECT';

      if (e.key === 'Escape') return;

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if ((e.key === 'n' || e.key === 'N') && !isTyping) {
        e.preventDefault();
        setAddDefaultStage(undefined);
        setAddOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Quick filter logic: applies on top of manual filters
  const quickFilteredDeals = useMemo(() => {
    if (!quickFilter) return deals;
    switch (quickFilter) {
      case 'stale-deals':
        return deals.filter((d) => isStale(d));
      case 'closing-soon':
        return deals.filter((d) => isApproachingDeadline(d) || isOverdue(d));
      case 'high-priority':
        return deals.filter((d) => d.priority === 'high');
      default:
        return deals;
    }
  }, [deals, quickFilter]);

  const filteredDeals = useMemo(() => {
    return quickFilteredDeals.filter((d) => {
      if (stageFilter !== 'all' && d.stage !== stageFilter) return false;
      if (priorityFilter !== 'all' && d.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const haystack = [
          d.clientName,
          d.company,
          d.email,
          ...d.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [quickFilteredDeals, search, stageFilter, priorityFilter]);

  const handleAdd = useCallback((deal: Deal) => {
    const activity = createActivity('created', 'Deal created');
    deal.activityLog = [activity];
    setDeals((prev) => [deal, ...prev]);
    toast.success('Deal added', { description: deal.clientName });
  }, []);

  const handleUpdate = useCallback((updated: Deal) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === updated.id ? updated : d))
    );
  }, []);

  const handleMove = useCallback(
    (id: string, stage: Stage) => {
      if (stage === 'won' || stage === 'lost') {
        const deal = deals.find((d) => d.id === id);
        setStageChange({
          dealId: id,
          dealName: deal?.clientName || 'this deal',
          targetStage: stage,
        });
        return;
      }
      const deal = deals.find((d) => d.id === id);
      if (!deal || deal.stage === stage) return;
      const activity = createActivity(
        'stage_changed',
        `Moved to ${STAGE_META[stage].label}`,
        deal.stage,
        stage
      );
      setDeals((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                stage,
                updatedAt: new Date().toISOString(),
                activityLog: [...d.activityLog, activity],
              }
            : d
        )
      );
    },
    [deals]
  );

  const handleMoveWithReason = useCallback(
    (id: string, stage: Stage, reason: string) => {
      const deal = deals.find((d) => d.id === id);
      if (!deal) return;
      const stageActivity = createActivity(
        'stage_changed',
        `Moved to ${STAGE_META[stage].label}`,
        deal.stage,
        stage
      );
      const reasonActivity = reason
        ? createActivity(
            'reason_set',
            stage === 'won' ? 'Win reason recorded' : 'Loss reason recorded',
            undefined,
            reason
          )
        : null;
      const newActivities = [stageActivity, reasonActivity].filter(
        (a): a is ActivityEntry => a !== null
      );
      setDeals((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                stage,
                closeReason: reason || undefined,
                updatedAt: new Date().toISOString(),
                activityLog: [...d.activityLog, ...newActivities],
              }
            : d
        )
      );
      setStageChange(null);
      toast.success(`Deal moved to ${stage === 'won' ? 'Won' : 'Lost'}`, {
        description: reason ? undefined : 'No reason provided',
      });
    },
    [deals]
  );

  // Delete with confirmation + undo
  const handleDeleteRequest = useCallback((id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    setDeleteConfirm({ dealId: id, dealName: deal.clientName });
  }, [deals]);

  const handleDeleteConfirm = useCallback(() => {
    const dealId = deleteConfirm?.dealId;
    const dealName = deleteConfirm?.dealName;
    if (!dealId) return;

    const deletedDeal = deals.find((d) => d.id === dealId);
    setDeals((prev) => prev.filter((d) => d.id !== dealId));
    setDeleteConfirm(null);
    setBulkSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(dealId);
      return next;
    });

    toast(`"${dealName}" deleted`, {
      action: {
        label: 'Undo',
        onClick: () => {
          if (deletedDeal) {
            setDeals((prev) => {
              const exists = prev.some((d) => d.id === deletedDeal.id);
              if (exists) return prev;
              return [deletedDeal, ...prev];
            });
            toast.success('Deal restored');
          }
        },
      },
      duration: 5000,
    });
  }, [deleteConfirm, deals]);

  // Bulk delete
  const handleBulkDelete = useCallback(() => {
    const ids = Array.from(bulkSelectedIds);
    if (ids.length === 0) return;
    const deletedDeals = deals.filter((d) => ids.includes(d.id));
    setDeals((prev) => prev.filter((d) => !ids.includes(d.id)));
    setBulkSelectedIds(new Set());
    toast(`${ids.length} deal${ids.length > 1 ? 's' : ''} deleted`, {
      action: {
        label: 'Undo',
        onClick: () => {
          setDeals((prev) => {
            const existingIds = new Set(prev.map((d) => d.id));
            const restored = deletedDeals.filter((d) => !existingIds.has(d.id));
            return [...restored, ...prev];
          });
          toast.success('Deals restored');
        },
      },
      duration: 5000,
    });
  }, [bulkSelectedIds, deals]);

  const handleBulkMove = useCallback(
    (stage: Stage) => {
      const ids = Array.from(bulkSelectedIds);
      if (ids.length === 0) return;
      if (stage === 'won' || stage === 'lost') {
        toast.error('Cannot bulk-move to Won or Lost. Move deals individually to record a reason.');
        return;
      }
      setDeals((prev) =>
        prev.map((d) => {
          if (!ids.includes(d.id) || d.stage === stage) return d;
          const activity = createActivity(
            'stage_changed',
            `Moved to ${STAGE_META[stage].label}`,
            d.stage,
            stage
          );
          return {
            ...d,
            stage,
            updatedAt: new Date().toISOString(),
            activityLog: [...d.activityLog, activity],
          };
        })
      );
      toast.success(`${ids.length} deal${ids.length > 1 ? 's' : ''} moved to ${STAGE_META[stage].label}`);
      setBulkSelectedIds(new Set());
    },
    [bulkSelectedIds]
  );

  const handleBulkPriority = useCallback(
    (priority: Priority) => {
      const ids = Array.from(bulkSelectedIds);
      if (ids.length === 0) return;
      setDeals((prev) =>
        prev.map((d) => {
          if (!ids.includes(d.id) || d.priority === priority) return d;
          const activity = createActivity(
            'priority_changed',
            `Priority changed to ${priority}`,
            d.priority,
            priority
          );
          return {
            ...d,
            priority,
            updatedAt: new Date().toISOString(),
            activityLog: [...d.activityLog, activity],
          };
        })
      );
      toast.success(`${ids.length} deal${ids.length > 1 ? 's' : ''} set to ${priority} priority`);
      setBulkSelectedIds(new Set());
    },
    [bulkSelectedIds]
  );

  const handleOpenDeal = useCallback((deal: Deal) => {
    setSelectedDeal(deal);
    setModalOpen(true);
  }, []);

  const handleAddDeal = useCallback(() => {
    setAddDefaultStage(undefined);
    setAddOpen(true);
  }, []);

  const handleAddDealAtStage = useCallback((stage: Stage) => {
    setAddDefaultStage(stage);
    setAddOpen(true);
  }, []);

  const handleExportJSON = useCallback(() => {
    exportJSON(deals);
    toast.success('Exported as JSON', {
      description: `${deals.length} deals downloaded`,
    });
  }, [deals]);

  const handleExportCSV = useCallback(() => {
    exportCSV(deals);
    toast.success('Exported as CSV', {
      description: `${deals.length} deals downloaded`,
    });
  }, [deals]);

  const handleImport = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const format = file.name.endsWith('.csv') ? 'csv' : 'json';
          const imported = parseImport(text, format);
          if (imported.length === 0) {
            toast.error('Import failed', {
              description: 'No valid deals found in the file',
            });
            return;
          }
          setDeals(imported);
          toast.success('Import successful', {
            description: `${imported.length} deals loaded`,
          });
        } catch {
          toast.error('Import failed', {
            description: 'Could not parse the file. Check the format.',
          });
        }
      };
      reader.readAsText(file);
    },
    []
  );

  const handleResetSample = useCallback(() => {
    setDeals(sampleDeals);
    toast.success('Reset to sample data', {
      description: `${sampleDeals.length} sample deals loaded`,
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearch('');
    setStageFilter('all');
    setPriorityFilter('all');
    setQuickFilter(null);
  }, []);

  const handleSaveView = useCallback((name: string) => {
    const newView: SavedView = {
      id: generateId(),
      name,
      search,
      stageFilter,
      priorityFilter,
    };
    setSavedViews((prev) => [...prev, newView]);
    toast.success('View saved', { description: name });
  }, [search, stageFilter, priorityFilter]);

  const handleApplyView = useCallback((v: SavedView) => {
    setSearch(v.search);
    setStageFilter(v.stageFilter);
    setPriorityFilter(v.priorityFilter);
    setQuickFilter(null);
  }, []);

  const handleDeleteView = useCallback((id: string) => {
    setSavedViews((prev) => prev.filter((v) => v.id !== id));
  }, []);

  const hasActiveFilters =
    search !== '' || stageFilter !== 'all' || priorityFilter !== 'all' || quickFilter !== null;

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-right" richColors />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Pipeline CRM
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Local-first sales pipeline
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 text-xs text-slate-400 dark:text-slate-500 sm:flex">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                All data stored locally
              </span>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        {/* Metrics */}
        <MetricsBar deals={deals} />

        {/* Toolbar */}
        <div className="mt-5">
          <Toolbar
            search={search}
            onSearchChange={setSearch}
            stageFilter={stageFilter}
            onStageFilterChange={setStageFilter}
            priorityFilter={priorityFilter}
            onPriorityFilterChange={setPriorityFilter}
            onAddDeal={handleAddDeal}
            onExportJSON={handleExportJSON}
            onExportCSV={handleExportCSV}
            onImport={handleImport}
            onResetSample={handleResetSample}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            view={view}
            onViewChange={setView}
            searchInputRef={searchInputRef}
            savedViews={savedViews}
            onSaveView={handleSaveView}
            onApplyView={handleApplyView}
            onDeleteView={handleDeleteView}
            quickFilter={quickFilter}
            onQuickFilterChange={setQuickFilter}
          />
        </div>

        {/* Filtered count */}
        {hasActiveFilters && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Showing {filteredDeals.length} of {deals.length} deals
          </p>
        )}

        {/* Content area: switches based on selected view */}
        <div className="mt-4">
          {view === 'dashboard' ? (
            <DashboardView deals={filteredDeals} onOpen={handleOpenDeal} allDeals={deals} />
          ) : view === 'table' ? (
            <DealTable
              deals={filteredDeals}
              onOpen={handleOpenDeal}
              onMove={handleMove}
              onDelete={handleDeleteRequest}
              bulkSelectedIds={bulkSelectedIds}
              onBulkToggle={(id) => setBulkSelectedIds((prev) => {
                const next = new Set(prev);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })}
              onBulkToggleAll={(allIds) => setBulkSelectedIds((prev) => {
                if (prev.size === allIds.length) return new Set();
                return new Set(allIds);
              })}
              onBulkMove={handleBulkMove}
              onBulkPriority={handleBulkPriority}
              onBulkDelete={handleBulkDelete}
            />
          ) : filteredDeals.length === 0 && !hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No deals yet
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Click &ldquo;New Deal&rdquo; to add your first client
              </p>
            </div>
          ) : filteredDeals.length === 0 && hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No matches found
              </p>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Try adjusting your search or filters
              </p>
            </div>
          ) : (
            <KanbanBoard
              deals={filteredDeals}
              onOpen={handleOpenDeal}
              onMove={handleMove}
              onDelete={handleDeleteRequest}
              onAddDeal={handleAddDealAtStage}
            />
          )}
        </div>
      </main>

      {/* Modals */}
      <DealModal
        deal={selectedDeal}
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setSelectedDeal(null);
        }}
        onUpdate={handleUpdate}
        onDelete={handleDeleteRequest}
      />
      <AddDealDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAdd={handleAdd}
        defaultStage={addDefaultStage}
      />
      <StageChangeDialog
        open={!!stageChange}
        dealId={stageChange?.dealId || null}
        dealName={stageChange?.dealName || ''}
        targetStage={stageChange?.targetStage || 'won'}
        onClose={() => setStageChange(null)}
        onConfirm={handleMoveWithReason}
      />
      <DeleteConfirmDialog
        open={!!deleteConfirm}
        dealName={deleteConfirm?.dealName || ''}
        onCancel={() => setDeleteConfirm(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
