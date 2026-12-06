import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  FileEdit,
  FileText,
  IndianRupee,
  Plus,
  Upload,
} from 'lucide-react';
import type { AppPage, HisaabReport } from '../types/hisaab';
import {
  formatDisplayDate,
  formatINR,
  formatTodayHeader,
  fromPaise,
  getTodayISODate,
  toPaise,
} from '../lib/accounting';
import { StatusBadge } from '../components/StatusBadge';

interface DashboardPageProps {
  reports: HisaabReport[];
  onNavigate: (page: AppPage) => void;
  onViewReport: (report: HisaabReport) => void;
  onManualEntry: () => void;
}

type SummaryScope = 'today' | 'all';

export const DashboardPage: React.FC<DashboardPageProps> = ({
  reports,
  onNavigate,
  onViewReport,
  onManualEntry,
}) => {
  const todayISO = getTodayISODate();
  const [scope, setScope] = useState<SummaryScope>('today');

  const todayReports = useMemo(
    () => reports.filter((r) => r.entry.date === todayISO),
    [reports, todayISO]
  );

  const activeReports = scope === 'today' ? todayReports : reports;

  const summary = useMemo(() => {
    if (activeReports.length === 0) {
      return {
        hasEntries: false,
        count: 0,
        totalSales: 0,
        totalUpi: 0,
        totalCommissions: 0,
        totalSuppliers: 0,
        previousCash: null as number | null,
        expectedBalanceCash: null as number | null,
        latestDate: null as string | null,
      };
    }

    let salesPaise = 0;
    let upiPaise = 0;
    let commissionsPaise = 0;
    let suppliersPaise = 0;

    for (const report of activeReports) {
      salesPaise += toPaise(report.entry.sales);
      upiPaise += toPaise(report.entry.upiPayment);
      commissionsPaise += toPaise(report.entry.commissionsGiven);
      suppliersPaise += toPaise(report.entry.cashGivenToSuppliers);
    }

    // Reports are sorted most-recent first; use latest entry in scope for cash-drawer balances
    const latest = activeReports[0];

    return {
      hasEntries: true,
      count: activeReports.length,
      totalSales: fromPaise(salesPaise),
      totalUpi: fromPaise(upiPaise),
      totalCommissions: fromPaise(commissionsPaise),
      totalSuppliers: fromPaise(suppliersPaise),
      previousCash: latest.entry.previousCash,
      expectedBalanceCash: latest.calculation.expectedBalanceCash,
      latestDate: latest.entry.date,
    };
  }, [activeReports]);

  const recentReports = reports.slice(0, 5);

  const metricCards = [
    {
      label: 'Total Sales',
      value: summary.hasEntries ? formatINR(summary.totalSales) : '₹0.00',
      subtext: summary.hasEntries
        ? `${summary.count} ${summary.count === 1 ? 'account' : 'accounts'} in view`
        : scope === 'today'
          ? 'No account recorded today'
          : 'No saved accounts yet',
    },
    {
      label: 'Total UPI Payments',
      value: summary.hasEntries ? formatINR(summary.totalUpi) : '₹0.00',
      subtext: 'Digital & QR receipts',
    },
    {
      label: 'Total Commissions Given',
      value: summary.hasEntries ? formatINR(summary.totalCommissions) : '₹0.00',
      subtext: 'Brokerage & dalali paid',
    },
    {
      label: 'Total Cash Given to Suppliers',
      value: summary.hasEntries ? formatINR(summary.totalSuppliers) : '₹0.00',
      subtext: 'Cash paid to parties/vendors',
    },
    {
      label: 'Previous Cash',
      value:
        summary.previousCash !== null ? formatINR(summary.previousCash) : '—',
      subtext: summary.hasEntries
        ? scope === 'today'
          ? "Today's opening cash"
          : `Latest (${formatDisplayDate(summary.latestDate ?? '')})`
        : 'Awaiting account entry',
    },
    {
      label: 'Expected Balance Cash',
      value:
        summary.expectedBalanceCash !== null
          ? formatINR(summary.expectedBalanceCash)
          : '—',
      subtext: summary.hasEntries
        ? 'Calculated closing drawer cash'
        : 'Calculated after entry',
      highlight: true,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <Calendar className="h-3.5 w-3.5 text-navy-600" />
              <span>{formatTodayHeader()}</span>
            </div>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
              Daily Shop Account Overview
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              Photograph your handwritten daily hisaab to verify sales, payouts, and closing cash.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onManualEntry}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <FileEdit className="h-4 w-4 text-navy-600" />
              <span>Manual Entry</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-navy-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Daily Hisaab</span>
            </button>
          </div>
        </div>
      </section>

      {/* Metrics Grid */}
      <section aria-labelledby="summary-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="summary-heading" className="text-base font-semibold text-zinc-900">
              Account Summary
            </h2>
            <p className="text-xs text-zinc-500">
              Showing real figures from your verified & saved hisaab records
            </p>
          </div>

          <div
            className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5"
            role="group"
            aria-label="Summary period"
          >
            <button
              type="button"
              onClick={() => setScope('today')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === 'today'
                  ? 'bg-navy-600 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Today ({todayReports.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === 'all'
                  ? 'bg-navy-600 text-white'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              All Saved ({reports.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metricCards.map((card) => (
            <div
              key={card.label}
              className={`rounded-xl border p-5 transition-colors ${
                card.highlight
                  ? 'border-navy-100 bg-navy-50/40'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {card.label}
                </span>
                <IndianRupee
                  className={`h-4 w-4 ${
                    card.highlight ? 'text-navy-600' : 'text-zinc-400'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{card.subtext}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Account History */}
      <section
        aria-labelledby="recent-history-heading"
        className="rounded-xl border border-zinc-200 bg-white"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2
              id="recent-history-heading"
              className="text-base font-semibold text-zinc-900"
            >
              Recent Account History
            </h2>
            <p className="text-xs text-zinc-500">
              Latest verified daily shop accounts stored on this device
            </p>
          </div>

          {reports.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-sm font-medium text-navy-600 transition-colors hover:text-navy-700"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        {recentReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-200 bg-ivory-50 text-zinc-500">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-zinc-900">
              No verified accounts saved yet
            </h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              Upload a photo of your daily notebook or enter values manually to generate your first verification report.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
              >
                <Plus className="h-4 w-4 text-navy-600" />
                <span>Upload Daily Hisaab</span>
              </button>
              <button
                type="button"
                onClick={onManualEntry}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
              >
                <FileEdit className="h-4 w-4 text-navy-600" />
                <span>Manual Entry</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-zinc-200 bg-ivory-50 text-xs font-medium uppercase tracking-wider text-zinc-500">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">Sales</th>
                    <th className="px-5 py-3 text-right">Expected Cash</th>
                    <th className="px-5 py-3 text-right">Written Balance</th>
                    <th className="px-5 py-3 text-right">Difference</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-sm">
                  {recentReports.map((report) => (
                    <tr
                      key={report.id}
                      className="transition-colors hover:bg-ivory-50/70"
                    >
                      <td className="px-5 py-3.5 font-medium text-zinc-900">
                        {formatDisplayDate(report.entry.date)}
                      </td>
                      <td className="px-5 py-3.5 text-right text-zinc-700 tabular-nums">
                        {formatINR(report.entry.sales)}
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
                        <button
                          type="button"
                          onClick={() => onViewReport(report)}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-navy-600 transition-colors hover:bg-navy-50 hover:text-navy-700"
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-zinc-200 md:hidden">
              {recentReports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => onViewReport(report)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-ivory-50"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-zinc-900">
                        {formatDisplayDate(report.entry.date)}
                      </span>
                      <StatusBadge status={report.calculation.status} />
                    </div>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      Sales {formatINR(report.entry.sales)} · Expected{' '}
                      {formatINR(report.calculation.expectedBalanceCash)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-zinc-900 tabular-nums">
                      {formatINR(report.calculation.difference, {
                        showPlusSign: true,
                      })}
                    </p>
                    <span className="text-xs font-medium text-navy-600">View</span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
