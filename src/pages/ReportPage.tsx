import React from 'react';
import {
  Check,
  Edit3,
  Printer,
  Save,
  Upload,
} from 'lucide-react';
import type { HisaabReport } from '../types/hisaab';
import {
  FIELD_METADATA,
  formatDisplayDate,
  formatINR,
  getStatusMeta,
} from '../lib/accounting';
import { StatusBadge } from '../components/StatusBadge';
import { Logo } from '../components/Logo';

interface ReportPageProps {
  report: HisaabReport;
  isSaved: boolean;
  onSaveReport: () => void;
  onEditValues: () => void;
  onUploadAnother: () => void;
}

export const ReportPage: React.FC<ReportPageProps> = ({
  report,
  isSaved,
  onSaveReport,
  onEditValues,
  onUploadAnother,
}) => {
  const { entry, calculation } = report;
  const statusMeta = getStatusMeta(calculation.status);

  const differenceText =
    calculation.difference === 0
      ? '₹0.00 (No discrepancy)'
      : calculation.difference < 0
        ? `${formatINR(calculation.difference)} (Short by ${formatINR(
            calculation.difference,
            { absolute: true }
          )})`
        : `${formatINR(calculation.difference, {
            showPlusSign: true,
          })} (Excess by ${formatINR(calculation.difference, {
            absolute: true,
          })})`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
            Verification Report
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Account summary for {formatDisplayDate(entry.date)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveReport}
            disabled={isSaved}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 ${
              isSaved
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'bg-navy-600 text-white hover:bg-navy-700'
            }`}
          >
            {isSaved ? (
              <>
                <Check className="h-4 w-4" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>Save Report</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onEditValues}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit Values</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Printer className="h-4 w-4" />
            <span>Print Report</span>
          </button>

          <button
            type="button"
            onClick={onUploadAnother}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-navy-700 transition-colors hover:bg-navy-50"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Another Hisaab</span>
          </button>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <article className="print-container rounded-xl border border-zinc-200 bg-white">
        {/* Statement Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 px-6 py-5">
          <div className="space-y-1">
            <div className="hidden print:block pb-2">
              <Logo compact />
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Daily Cash Verification Statement
            </p>
            <h2 className="text-lg font-semibold text-zinc-900">
              Account Date: {formatDisplayDate(entry.date)}
            </h2>
            <p className="text-xs text-zinc-500">
              Entry Method:{' '}
              {report.source === 'ai'
                ? 'AI Notebook Extraction (User Confirmed)'
                : 'Manual Entry'}
            </p>
          </div>

          <StatusBadge status={calculation.status} size="md" />
        </div>

        {/* Status & Discrepancy Banner */}
        <div className={`border-b px-6 py-4 ${statusMeta.panelClass}`}>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className={`text-sm font-semibold ${statusMeta.textClass}`}>
                {statusMeta.label}
              </p>
              <p className="text-xs text-zinc-600">{statusMeta.description}</p>
            </div>
            <div className="text-left sm:text-right">
              <span className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                Difference (Written - Expected)
              </span>
              <span
                className={`text-lg font-semibold tabular-nums ${statusMeta.textClass}`}
              >
                {differenceText}
              </span>
            </div>
          </div>
        </div>

        {/* Key Balance Comparison */}
        <div className="grid grid-cols-1 divide-y divide-zinc-200 border-b border-zinc-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Expected Balance Cash
            </span>
            <p className="mt-1.5 text-xl font-semibold text-zinc-900 tabular-nums">
              {formatINR(calculation.expectedBalanceCash)}
            </p>
          </div>
          <div className="px-6 py-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Written Balance Cash
            </span>
            <p className="mt-1.5 text-xl font-semibold text-zinc-900 tabular-nums">
              {formatINR(calculation.writtenBalanceCash)}
            </p>
          </div>
          <div className="px-6 py-4">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Difference
            </span>
            <p
              className={`mt-1.5 text-xl font-semibold tabular-nums ${statusMeta.textClass}`}
            >
              {formatINR(calculation.difference, { showPlusSign: true })}
            </p>
          </div>
        </div>

        {/* Seven Extracted Fields Table */}
        <div className="px-6 py-5">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Verified Notebook Values (7 Fields)
          </h3>

          <div className="overflow-hidden rounded-lg border border-zinc-200">
            <table className="w-full border-collapse text-left text-sm">
              <tbody className="divide-y divide-zinc-200">
                <tr className="bg-ivory-50/50">
                  <th className="px-4 py-3 font-medium text-zinc-700" scope="row">
                    Date
                  </th>
                  <td className="px-4 py-3 text-right font-medium text-zinc-900 tabular-nums">
                    {formatDisplayDate(entry.date)} ({entry.date})
                  </td>
                </tr>
                {FIELD_METADATA.map((meta) => (
                  <tr key={meta.key} className="bg-white">
                    <th className="px-4 py-3 font-medium text-zinc-700" scope="row">
                      <span>{meta.label}</span>
                      <span className="ml-2 hidden text-xs font-normal text-zinc-400 sm:inline">
                        {meta.hint}
                      </span>
                    </th>
                    <td className="px-4 py-3 text-right font-medium text-zinc-900 tabular-nums">
                      {formatINR(entry[meta.key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Formula Reference */}
          <div className="mt-5 rounded-lg border border-zinc-200 bg-ivory-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Formula Used ({calculation.formulaName})
            </p>
            <p className="mt-1 text-xs font-medium text-zinc-700 sm:text-sm">
              {calculation.formulaExpression}
            </p>
          </div>
        </div>
      </article>
    </div>
  );
};
