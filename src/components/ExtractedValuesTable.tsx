import React, { useState } from 'react';
import { AlertCircle, Calculator, Check, HelpCircle } from 'lucide-react';
import type {
  ConfirmedHisaabEntry,
  ExtractedHisaab,
  NumericFieldKey,
} from '../types/hisaab';
import {
  AVAILABLE_FORMULAS,
  FIELD_METADATA,
  getTodayISODate,
  parseRupeeInput,
  STANDARD_SHOP_FORMULA,
} from '../lib/accounting';

interface ExtractedValuesTableProps {
  initialData: ExtractedHisaab;
  source: 'ai' | 'manual';
  onSubmit: (entry: ConfirmedHisaabEntry, formulaId: string) => void;
  onBack?: () => void;
}

type NumericInputState = Record<NumericFieldKey, string>;
type ConfirmationFlags = Record<'date' | NumericFieldKey, boolean>;

function toInitialStrings(data: ExtractedHisaab): NumericInputState {
  return {
    sales: data.sales.value !== null ? String(data.sales.value) : '',
    commissionsGiven:
      data.commissionsGiven.value !== null ? String(data.commissionsGiven.value) : '',
    upiPayment: data.upiPayment.value !== null ? String(data.upiPayment.value) : '',
    cashGivenToSuppliers:
      data.cashGivenToSuppliers.value !== null ? String(data.cashGivenToSuppliers.value) : '',
    previousCash: data.previousCash.value !== null ? String(data.previousCash.value) : '',
    balanceCash: data.balanceCash.value !== null ? String(data.balanceCash.value) : '',
  };
}

function toInitialFlags(data: ExtractedHisaab): ConfirmationFlags {
  return {
    date: data.date.needsConfirmation,
    sales: data.sales.needsConfirmation,
    commissionsGiven: data.commissionsGiven.needsConfirmation,
    upiPayment: data.upiPayment.needsConfirmation,
    cashGivenToSuppliers: data.cashGivenToSuppliers.needsConfirmation,
    previousCash: data.previousCash.needsConfirmation,
    balanceCash: data.balanceCash.needsConfirmation,
  };
}

export const ExtractedValuesTable: React.FC<ExtractedValuesTableProps> = ({
  initialData,
  source,
  onSubmit,
  onBack,
}) => {
  const [dateValue, setDateValue] = useState<string>(
    initialData.date.value || getTodayISODate()
  );
  const [numericInputs, setNumericInputs] = useState<NumericInputState>(() =>
    toInitialStrings(initialData)
  );
  const [needsReview, setNeedsReview] = useState<ConfirmationFlags>(() =>
    toInitialFlags(initialData)
  );
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'date' | NumericFieldKey, string>>>(
    {}
  );
  const [formulaId, setFormulaId] = useState<string>(STANDARD_SHOP_FORMULA.id);

  const selectedFormula =
    AVAILABLE_FORMULAS.find((f) => f.id === formulaId) ?? STANDARD_SHOP_FORMULA;

  const flaggedCount = Object.values(needsReview).filter(Boolean).length;

  const handleNumericChange = (key: NumericFieldKey, raw: string) => {
    setNumericInputs((prev) => ({ ...prev, [key]: raw }));
    setNeedsReview((prev) => ({ ...prev, [key]: false }));

    if (fieldErrors[key]) {
      const parsed = parseRupeeInput(raw);
      setFieldErrors((prev) => ({
        ...prev,
        [key]: parsed.error,
      }));
    }
  };

  const handleDateChange = (raw: string) => {
    setDateValue(raw);
    setNeedsReview((prev) => ({ ...prev, date: false }));
    if (fieldErrors.date && raw.trim() !== '') {
      setFieldErrors((prev) => ({ ...prev, date: undefined }));
    }
  };

  const confirmField = (key: 'date' | NumericFieldKey) => {
    setNeedsReview((prev) => ({ ...prev, [key]: false }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const nextErrors: Partial<Record<'date' | NumericFieldKey, string>> = {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue.trim())) {
      nextErrors.date = 'Please select a valid account date';
    }

    const parsedNumbers: Partial<Record<NumericFieldKey, number>> = {};
    for (const meta of FIELD_METADATA) {
      const result = parseRupeeInput(numericInputs[meta.key]);
      if (result.value === null) {
        nextErrors[meta.key] = result.error ?? 'Enter a valid amount';
      } else {
        parsedNumbers[meta.key] = result.value;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onSubmit(
      {
        date: dateValue.trim(),
        sales: parsedNumbers.sales!,
        commissionsGiven: parsedNumbers.commissionsGiven!,
        upiPayment: parsedNumbers.upiPayment!,
        cashGivenToSuppliers: parsedNumbers.cashGivenToSuppliers!,
        previousCash: parsedNumbers.previousCash!,
        balanceCash: parsedNumbers.balanceCash!,
      },
      selectedFormula.id
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              {source === 'ai'
                ? 'Review Extracted Notebook Values'
                : 'Enter Daily Account Values'}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-500">
              {source === 'ai'
                ? 'Verify each number against your notebook photo. Missing or unclear fields are never assumed to be zero.'
                : 'Enter all seven values from your daily account notebook before calculating.'}
            </p>
          </div>
          {source === 'ai' && flaggedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
              <HelpCircle className="h-3.5 w-3.5" />
              {flaggedCount} {flaggedCount === 1 ? 'field needs' : 'fields need'} confirmation
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-200 bg-ivory-50 text-xs font-medium uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-3">Account Field</th>
                <th className="px-5 py-3">Value</th>
                <th className="hidden px-5 py-3 sm:table-cell">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {/* Row 1: Date */}
              <tr className={needsReview.date ? 'bg-amber-50/30' : 'bg-white'}>
                <td className="px-5 py-4 align-top">
                  <label
                    htmlFor="field-date"
                    className="block text-sm font-medium text-zinc-900"
                  >
                    Date
                  </label>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Date written on the hisaab page
                  </p>
                  {initialData.date.rawText && (
                    <p className="mt-1 text-xs text-zinc-500">
                      Read in photo: <span className="font-medium text-zinc-700">{initialData.date.rawText}</span>
                    </p>
                  )}
                  {initialData.date.note && needsReview.date && (
                    <p className="mt-1 text-xs text-amber-700">{initialData.date.note}</p>
                  )}
                </td>
                <td className="px-5 py-4 align-top">
                  <input
                    id="field-date"
                    type="date"
                    value={dateValue}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className={`w-full min-w-[160px] rounded-lg border bg-white px-3 py-2 text-sm text-zinc-900 tabular-nums transition-colors focus:outline-none focus:ring-2 ${
                      fieldErrors.date
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                        : 'border-zinc-300 focus:border-navy-600 focus:ring-navy-100'
                    }`}
                  />
                  {fieldErrors.date && (
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-red-700">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {fieldErrors.date}
                    </p>
                  )}
                </td>
                <td className="hidden px-5 py-4 align-top sm:table-cell">
                  {needsReview.date ? (
                    <button
                      type="button"
                      onClick={() => confirmField('date')}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
                      title="Mark date as confirmed"
                    >
                      <span>Confirm</span>
                      <Check className="h-3 w-3" />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600">
                      <Check className="h-3 w-3 text-emerald-700" />
                      Confirmed
                    </span>
                  )}
                </td>
              </tr>

              {/* Rows 2-7: Numeric Fields */}
              {FIELD_METADATA.map((meta) => {
                const fieldInfo = initialData[meta.key];
                const isFlagged = needsReview[meta.key];
                const error = fieldErrors[meta.key];
                const valStr = numericInputs[meta.key];

                return (
                  <tr
                    key={meta.key}
                    className={isFlagged ? 'bg-amber-50/30' : 'bg-white'}
                  >
                    <td className="px-5 py-4 align-top">
                      <label
                        htmlFor={`field-${meta.key}`}
                        className="block text-sm font-medium text-zinc-900"
                      >
                        {meta.label}
                      </label>
                      <p className="mt-0.5 text-xs text-zinc-500">{meta.hint}</p>
                      {fieldInfo.rawText && (
                        <p className="mt-1 text-xs text-zinc-500">
                          Read in photo:{' '}
                          <span className="font-medium text-zinc-700">
                            {fieldInfo.rawText}
                          </span>
                        </p>
                      )}
                      {fieldInfo.note && isFlagged && (
                        <p className="mt-1 text-xs text-amber-700">{fieldInfo.note}</p>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-zinc-500"
                          aria-hidden="true"
                        >
                          ₹
                        </span>
                        <input
                          id={`field-${meta.key}`}
                          type="text"
                          inputMode="decimal"
                          placeholder="0.00"
                          value={valStr}
                          onChange={(e) => handleNumericChange(meta.key, e.target.value)}
                          className={`w-full min-w-[150px] rounded-lg border bg-white py-2 pl-7 pr-3 text-right text-sm font-medium text-zinc-900 tabular-nums transition-colors placeholder:text-zinc-400 focus:outline-none focus:ring-2 ${
                            error
                              ? 'border-red-300 focus:border-red-500 focus:ring-red-200'
                              : isFlagged
                                ? 'border-amber-300 focus:border-navy-600 focus:ring-navy-100'
                                : 'border-zinc-300 focus:border-navy-600 focus:ring-navy-100'
                          }`}
                        />
                      </div>
                      {error && (
                        <p className="mt-1.5 flex items-center gap-1 text-xs text-red-700">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          {error}
                        </p>
                      )}
                      {/* Mobile confirmation indicator */}
                      <div className="mt-2 sm:hidden">
                        {isFlagged && valStr.trim() !== '' ? (
                          <button
                            type="button"
                            onClick={() => confirmField(meta.key)}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                          >
                            Confirm value
                            <Check className="h-3 w-3" />
                          </button>
                        ) : isFlagged ? (
                          <span className="text-xs font-medium text-amber-700">
                            Required — enter 0 if none
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="hidden px-5 py-4 align-top sm:table-cell">
                      {isFlagged ? (
                        valStr.trim() !== '' ? (
                          <button
                            type="button"
                            onClick={() => confirmField(meta.key)}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100"
                            title="Mark this extracted value as verified"
                          >
                            <span>Confirm</span>
                            <Check className="h-3 w-3" />
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                            Needs input
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600">
                          <Check className="h-3 w-3 text-emerald-700" />
                          Confirmed
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modular Accounting Formula Display */}
      <div className="rounded-xl border border-zinc-200 bg-ivory-100/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Accounting Formula Applied
          </span>
          {AVAILABLE_FORMULAS.length > 1 && (
            <select
              aria-label="Select accounting formula"
              value={formulaId}
              onChange={(e) => setFormulaId(e.target.value)}
              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700"
            >
              {AVAILABLE_FORMULAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="mt-1.5 text-sm font-medium text-zinc-800">
          {selectedFormula.expression}
        </p>
        <p className="mt-1 text-xs text-zinc-500">{selectedFormula.description}</p>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600"
          >
            Back to Upload
          </button>
        ) : (
          <div />
        )}

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
        >
          <Calculator className="h-4 w-4" />
          <span>Calculate & Verify Balance</span>
        </button>
      </div>
    </form>
  );
};
