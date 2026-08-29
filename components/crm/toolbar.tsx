'use client';

import { useRef, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Upload,
  Filter,
  X,
  LayoutGrid,
  Table2,
  BarChart3,
  Bookmark,
  Zap,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import type { Stage, Priority, ViewType, SavedView } from '@/lib/types';
import { STAGE_META, STAGE_ORDER } from '@/lib/types';
import { cn } from '@/lib/utils';

interface ToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  stageFilter: Stage | 'all';
  onStageFilterChange: (v: Stage | 'all') => void;
  priorityFilter: Priority | 'all';
  onPriorityFilterChange: (v: Priority | 'all') => void;
  onAddDeal: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImport: (file: File) => void;
  onResetSample: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  view: ViewType;
  onViewChange: (v: ViewType) => void;
  searchInputRef?: React.Ref<HTMLInputElement>;
  savedViews: SavedView[];
  onSaveView: (name: string) => void;
  onApplyView: (v: SavedView) => void;
  onDeleteView: (id: string) => void;
  quickFilter: string | null;
  onQuickFilterChange: (v: string | null) => void;
}

const QUICK_FILTERS: { id: string; label: string }[] = [
  { id: 'stale-deals', label: 'Stale Deals' },
  { id: 'closing-soon', label: 'Closing Soon' },
  { id: 'high-priority', label: 'High Priority' },
];

export function Toolbar({
  search,
  onSearchChange,
  stageFilter,
  onStageFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  onAddDeal,
  onExportJSON,
  onExportCSV,
  onImport,
  onResetSample,
  hasActiveFilters,
  onClearFilters,
  view,
  onViewChange,
  searchInputRef,
  savedViews,
  onSaveView,
  onApplyView,
  onDeleteView,
  quickFilter,
  onQuickFilterChange,
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [saveViewName, setSaveViewName] = useState('');

  const viewOptions: { value: ViewType; label: string; icon: typeof LayoutGrid }[] = [
    { value: 'board', label: 'Board', icon: LayoutGrid },
    { value: 'table', label: 'Table', icon: Table2 },
    { value: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  ];

  const handleSaveView = () => {
    if (!saveViewName.trim()) return;
    onSaveView(saveViewName.trim());
    setSaveViewName('');
    setShowSaveInput(false);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        {/* View toggle */}
        <div className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 shadow-sm">
          {viewOptions.map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.value}
                onClick={() => onViewChange(opt.value)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  view === opt.value
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            ref={searchInputRef}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search clients, companies, tags... (press /)"
            className="h-9 pl-9"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Stage filter */}
        <Select
          value={stageFilter}
          onValueChange={(v) => onStageFilterChange(v as Stage | 'all')}
        >
          <SelectTrigger className="h-9 w-full sm:w-[140px]">
            <Filter className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
            <SelectValue placeholder="Stage" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stages</SelectItem>
            {STAGE_ORDER.map((s) => (
              <SelectItem key={s} value={s}>
                {STAGE_META[s].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Priority filter */}
        <Select
          value={priorityFilter}
          onValueChange={(v) =>
            onPriorityFilterChange(v as Priority | 'all')
          }
        >
          <SelectTrigger className="h-9 w-full sm:w-[130px]">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-9 text-slate-500"
          >
            <X className="mr-1 h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Quick filter presets */}
        <div className="hidden items-center gap-1.5 sm:flex">
          {QUICK_FILTERS.map((qf) => (
            <button
              key={qf.id}
              onClick={() =>
                onQuickFilterChange(quickFilter === qf.id ? null : qf.id)
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
                quickFilter === qf.id
                  ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/50 dark:text-blue-400'
                  : 'border-border bg-card text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              )}
            >
              <Zap className="h-3 w-3" />
              {qf.label}
            </button>
          ))}
        </div>

        {/* Saved views dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9">
              <Bookmark className="mr-1.5 h-3.5 w-3.5" />
              Views
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Saved Views</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {savedViews.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded px-2"
              >
                <button
                  onClick={() => onApplyView(v)}
                  className="flex-1 py-1.5 text-left text-sm hover:text-blue-600"
                >
                  {v.name}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteView(v.id);
                  }}
                  className="ml-2 p-1 text-slate-300 hover:text-rose-500"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            <DropdownMenuSeparator />
            {showSaveInput ? (
              <div className="px-2 py-1.5">
                <div className="flex gap-1.5">
                  <Input
                    value={saveViewName}
                    onChange={(e) => setSaveViewName(e.target.value)}
                    placeholder="View name..."
                    className="h-8 text-xs"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveView();
                      if (e.key === 'Escape') {
                        setShowSaveInput(false);
                        setSaveViewName('');
                      }
                    }}
                    autoFocus
                  />
                  <Button size="sm" className="h-8 px-2" onClick={handleSaveView}>
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ) : (
              <DropdownMenuItem onClick={() => setShowSaveInput(true)}>
                <Plus className="mr-2 h-3.5 w-3.5" />
                Save current view
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Data menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-9">
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Data
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Export</DropdownMenuLabel>
            <DropdownMenuItem onClick={onExportJSON}>
              Export as JSON
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onExportCSV}>
              Export as CSV
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Import</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
              <Upload className="mr-2 h-3.5 w-3.5" />
              Import from file
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onResetSample}
              className="text-amber-600 focus:text-amber-600"
            >
              Reset to sample data
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = '';
          }}
        />

        <Button size="sm" className="h-9" onClick={onAddDeal}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          New Deal
        </Button>
      </div>
    </div>
  );
}
