import type { HisaabReport } from '../types/hisaab';

export interface HisaabStorageAdapter {
  listReports(): HisaabReport[];
  getReportById(id: string): HisaabReport | null;
  saveReport(report: HisaabReport): HisaabReport[];
  deleteReport(id: string): HisaabReport[];
}

const STORAGE_KEY = 'ai_hisaab_checker_reports_v1';

function sortReports(reports: HisaabReport[]): HisaabReport[] {
  return [...reports].sort((a, b) => {
    const dateCompare = b.entry.date.localeCompare(a.entry.date);
    if (dateCompare !== 0) return dateCompare;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function isValidReport(item: unknown): item is HisaabReport {
  if (!item || typeof item !== 'object') return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.createdAt === 'string' &&
    typeof r.updatedAt === 'string' &&
    r.entry !== null &&
    typeof r.entry === 'object' &&
    r.calculation !== null &&
    typeof r.calculation === 'object'
  );
}

export class LocalStorageHisaabAdapter implements HisaabStorageAdapter {
  private readAll(): HisaabReport[] {
    if (typeof window === 'undefined' || !window.localStorage) {
      return [];
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return sortReports(parsed.filter(isValidReport));
    } catch {
      return [];
    }
  }

  private writeAll(reports: HisaabReport[]): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sortReports(reports)));
  }

  listReports(): HisaabReport[] {
    return this.readAll();
  }

  getReportById(id: string): HisaabReport | null {
    return this.readAll().find((r) => r.id === id) ?? null;
  }

  saveReport(report: HisaabReport): HisaabReport[] {
    const existing = this.readAll();
    const index = existing.findIndex((r) => r.id === report.id);
    const next =
      index >= 0
        ? existing.map((r) => (r.id === report.id ? report : r))
        : [report, ...existing];
    const sorted = sortReports(next);
    this.writeAll(sorted);
    return sorted;
  }

  deleteReport(id: string): HisaabReport[] {
    const next = this.readAll().filter((r) => r.id !== id);
    this.writeAll(next);
    return next;
  }
}

export const hisaabStorage: HisaabStorageAdapter = new LocalStorageHisaabAdapter();

export function createReportId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `hisaab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
