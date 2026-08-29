import type { CRMData, Deal } from './types';
import { sampleDeals } from './sample-data';

const STORAGE_KEY = 'crm_pipeline_data';
const VERSION = 1;

export function loadData(): CRMData {
  if (typeof window === 'undefined') {
    return { deals: sampleDeals, version: VERSION };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: CRMData = { deals: sampleDeals, version: VERSION };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as CRMData;
    if (!parsed.deals || !Array.isArray(parsed.deals)) {
      const initial: CRMData = { deals: sampleDeals, version: VERSION };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return parsed;
  } catch {
    return { deals: sampleDeals, version: VERSION };
  }
}

export function saveData(data: CRMData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function generateId(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
  );
}

export function exportJSON(deals: Deal[]): void {
  const data: CRMData = { deals, version: VERSION };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  downloadBlob(blob, `crm-export-${dateStamp()}.json`);
}

export function exportCSV(deals: Deal[]): void {
  const headers = [
    'id',
    'clientName',
    'company',
    'email',
    'phone',
    'dealSize',
    'stage',
    'priority',
    'tags',
    'notes',
    'expectedCloseDate',
    'closeReason',
    'lastContactedAt',
    'createdAt',
    'updatedAt',
  ];
  const rows = deals.map((d) => [
    d.id,
    csvEscape(d.clientName),
    csvEscape(d.company),
    csvEscape(d.email),
    csvEscape(d.phone),
    d.dealSize,
    d.stage,
    d.priority,
    csvEscape(d.tags.join('; ')),
    csvEscape(d.notes.map((n) => n.text).join(' | ')),
    d.expectedCloseDate || '',
    csvEscape(d.closeReason || ''),
    d.lastContactedAt || '',
    d.createdAt,
    d.updatedAt,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  downloadBlob(blob, `crm-export-${dateStamp()}.csv`);
}

export function parseImport(
  text: string,
  format: 'json' | 'csv'
): Deal[] {
  if (format === 'json') {
    const parsed = JSON.parse(text) as CRMData | Deal[];
    const deals = Array.isArray(parsed)
      ? parsed
      : parsed.deals;
    return deals.map(normalizeDeal);
  }
  return parseCSV(text);
}

function normalizeDeal(d: Deal): Deal {
  return {
    id: d.id || generateId(),
    clientName: d.clientName || 'Unnamed',
    company: d.company || '',
    email: d.email || '',
    phone: d.phone || '',
    dealSize: Number(d.dealSize) || 0,
    stage: d.stage || 'lead',
    priority: d.priority || 'medium',
    tags: Array.isArray(d.tags) ? d.tags : [],
    notes: Array.isArray(d.notes)
      ? d.notes.map((n) => ({
          id: n.id || generateId(),
          text: n.text || '',
          createdAt: n.createdAt || new Date().toISOString(),
        }))
      : [],
    activityLog: Array.isArray(d.activityLog)
      ? d.activityLog.map((a) => ({
          id: a.id || generateId(),
          type: a.type || 'field_updated',
          description: a.description || '',
          createdAt: a.createdAt || new Date().toISOString(),
          fromValue: a.fromValue,
          toValue: a.toValue,
        }))
      : [],
    expectedCloseDate: d.expectedCloseDate,
    closeReason: d.closeReason,
    lastContactedAt: d.lastContactedAt,
    createdAt: d.createdAt || new Date().toISOString(),
    updatedAt: d.updatedAt || new Date().toISOString(),
  };
}

function parseCSV(text: string): Deal[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = splitCSVLine(lines[0]);
  const deals: Deal[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCSVLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = (cells[idx] || '').trim();
    });
    deals.push(
      normalizeDeal({
        id: row.id || generateId(),
        clientName: row.clientName || '',
        company: row.company || '',
        email: row.email || '',
        phone: row.phone || '',
        dealSize: parseFloat(row.dealSize) || 0,
        stage: (row.stage as Deal['stage']) || 'lead',
        priority: (row.priority as Deal['priority']) || 'medium',
        tags: row.tags ? row.tags.split(';').map((t) => t.trim()) : [],
        notes: row.notes
          ? row.notes.split('|').map((t) => ({
              id: generateId(),
              text: t.trim(),
              createdAt: new Date().toISOString(),
            }))
          : [],
        activityLog: [],
        expectedCloseDate: row.expectedCloseDate || undefined,
        closeReason: row.closeReason || undefined,
        lastContactedAt: row.lastContactedAt || undefined,
        createdAt: row.createdAt || new Date().toISOString(),
        updatedAt: row.updatedAt || new Date().toISOString(),
      })
    );
  }
  return deals;
}

function splitCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function csvEscape(value: string): string {
  if (!value) return '';
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}
