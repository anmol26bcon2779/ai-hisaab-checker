import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Eye,
  FileText,
  Filter,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppPage, HisaabReport, VerificationStatus } from '../types/hisaab';
import { formatDisplayDate, formatINR } from '../lib/accounting';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface HistoryPageProps {
  reports: HisaabReport[];
  onViewReport: (report: HisaabReport) => void;
  onDeleteReport: (id: string) => void;
  onNavigate: (page: AppPage) => void;
}

type StatusFilter = 'ALL' | VerificationStatus;

export const HistoryPage: React.FC<HistoryPageProps> = ({
  reports,
  onViewReport,
  onDeleteReport,
  onNavigate,
}) => {
  const [dateSearch, setDateSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [reportToDelete, setReportToDelete] = useState<HisaabReport | null>(null);

  const filteredReports = useMemo(() => {
    const query = dateSearch.trim().toLowerCase();
    return reports.filter((report) => {
      if (statusFilter !== 'ALL' && report.calculation.status !== statusFilter) {
        return false;
      }
      if (query) {
        const rawDate = report.entry.date.toLowerCase();
        const prettyDate = formatDisplayDate(report.entry.date).toLowerCase();
        if (!rawDate.includes(query) && !prettyDate.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [reports, dateSearch, statusFilter]);

  const hasActiveFilters = dateSearch.trim() !== '' || statusFilter !== 'ALL';

  const clearFilters = () => {
    setDateSearch('');
    setStatusFilter('ALL');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
            Account History
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Review, search, and print previously verified daily shop accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('upload')}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-700"
        >
          <Upload className="h-4 w-4" />
          <span>Upload Daily Hisaab</span>
        </button>
      </div>

      {/* Search and Filter Controls */}
      {reports.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={dateSearch}
              onChange={(e) => setDateSearch(e.target.value)}
              placeholder="Search by date (e.g. 2026-12-06 or Dec)"
              aria-label="Search reports by date"
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-8 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-100"
            />
            {dateSearch && (
              <button
                type="button"
                onClick={() => setDateSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                aria-label="Clear date search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
              <Filter className="h-3.5 w-3.5" />
              Status:
            </span>
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'MATCHED', label: 'Matched' },
                { id: 'SHORT', label: 'Cash Short' },
                { id: 'EXCESS', label: 'Cash Excess' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === opt.id
                    ? 'bg-navy-600 text-white'
                    : 'border border-zinc-200 bg-ivory-50 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-1 text-xs font-medium text-navy-600 hover:text-navy-700"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* Records List / Empty States */}
      {reports.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-ivory-50 text-zinc-500">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-zinc-900">
            No account history yet
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
            Verified daily reports that you save will appear here for future reference and printing.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-navy-600 px-4 py-2 text-sm font-medium text-white hover:bg-navy-700"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Daily Hisaab</span>
          </button>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white px-6 py-12 text-center">
          <Calendar className="mx-auto h-8 w-8 text-zinc-400" />
          <h2 className="mt-3 text-base font-semibold text-zinc-900">
            No matching accounts found
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Try clearing your date search or choosing a different status filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200 bg-ivory-50 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Sales</th>
                  <th className="px-5 py-3 text-right">UPI</th>
                  <th className="px-5 py-3 text-right">Expected Cash</th>
                  <th className="px-5 py-3 text-right">Written Balance</th>
                  <th className="px-5 py-3 text-right">Difference</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-sm">
                {filteredReports.map((report) => (
                  <tr
                    key={report.id}
                    className="transition-colors hover:bg-ivory-50/70"
                  >
                    <td className="px-5 py-3.5 font-medium text-zinc-900">
                      <div>{formatDisplayDate(report.entry.date)}</div>
                      <div className="text-xs font-normal text-zinc-400">
                        {report.entry.date}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right text-zinc-700 tabular-nums">
                      {formatINR(report.entry.sales)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-zinc-700 tabular-nums">
                      {formatINR(report.entry.upiPayment)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-zinc-700 tabular-nums">
                      {formatINR(report.calculation.expectedBalanceCash)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-zinc-700 tabular-nums">
                      {formatINR(report.calculation.writtenBalanceCash)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-zinc-900 tabular-nums">
                      {formatINR(report.calculation.difference, {
                        showPlusSign: true,
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={report.calculation.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewReport(report)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-navy-600 transition-colors hover:bg-navy-50 hover:text-navy-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportToDelete(report)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete report for ${formatDisplayDate(report.entry.date)}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-zinc-200 md:hidden">
            {filteredReports.map((report) => (
              <div key={report.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">
                      {formatDisplayDate(report.entry.date)}
                    </p>
                    <p className="text-xs text-zinc-500">{report.entry.date}</p>
                  </div>
                  <StatusBadge status={report.calculation.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-lg bg-ivory-50 p-3 text-xs">
                  <div>
                    <span className="text-zinc-500">Sales</span>
                    <p className="font-medium text-zinc-900 tabular-nums">
                      {formatINR(report.entry.sales)}
                    </p>
                  </div>
                  <div>
                    <span className="text-zinc-500">Expected</span>
                    <p className="font-medium text-zinc-900 tabular-nums">
                      {formatINR(report.calculation.expectedBalanceCash)}
                    </p>
                  </div>
                  <div>
                    <span className="text-zinc-500">Written</span>
                    <p className="font-medium text-zinc-900 tabular-nums">
                      {formatINR(report.calculation.writtenBalanceCash)}
                    </p>
                  </div>
                  <div>
                    <span className="text-zinc-500">Difference</span>
                    <p className="font-semibold text-zinc-900 tabular-nums">
                      {formatINR(report.calculation.difference, {
                        showPlusSign: true,
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReportToDelete(report)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewReport(report)}
                    className="inline-flex items-center gap-1 rounded-lg bg-navy-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Report</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={reportToDelete !== null}
        title="Delete Verification Report?"
        description={
          reportToDelete
            ? `This will permanently remove the saved account record for ${formatDisplayDate(
                reportToDelete.entry.date
              )} from this device.`
            : ''
        }
        confirmLabel="Delete Report"
        onCancel={() => setReportToDelete(null)}
        onConfirm={() => {
          if (reportToDelete) {
            onDeleteReport(reportToDelete.id);
            setReportToDelete(null);
          }
        }}
      />
    </div>
  );
};
