import type {
  CalculationResult,
  ConfirmedHisaabEntry,
  NumericFieldKey,
  VerificationStatus,
} from '../types/hisaab';

export interface AccountingFormula {
  id: string;
  name: string;
  expression: string;
  description: string;
  calculateExpectedPaise: (entryPaise: Record<NumericFieldKey, number>) => number;
}

export const STANDARD_SHOP_FORMULA: AccountingFormula = {
  id: 'standard-shop-v1',
  name: 'Standard Daily Cash Formula',
  expression:
    'Expected Balance Cash = Sales - Commissions Given - UPI Payment - Cash Given to Suppliers + Previous Cash',
  description:
    'Subtracts commissions, UPI receipts, and supplier cash payouts from daily sales, then adds opening previous cash.',
  calculateExpectedPaise: (p) =>
    p.sales - p.commissionsGiven - p.upiPayment - p.cashGivenToSuppliers + p.previousCash,
};

export const AVAILABLE_FORMULAS: AccountingFormula[] = [STANDARD_SHOP_FORMULA];

export function getFormulaById(id?: string): AccountingFormula {
  return AVAILABLE_FORMULAS.find((f) => f.id === id) ?? STANDARD_SHOP_FORMULA;
}

/**
 * Converts a rupee amount into integer paise to avoid floating-point rounding drift.
 */
export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) {
    throw new Error('Amount must be a finite number.');
  }
  return Math.round(rupees * 100);
}

/**
 * Converts integer paise back to rupees with exact 2-decimal representation.
 */
export function fromPaise(paise: number): number {
  return Number((paise / 100).toFixed(2));
}

/**
 * Parses a user-entered currency string into a validated non-negative rupee number accurate to paise.
 * Returns null for empty strings or invalid numbers.
 */
export function parseRupeeInput(raw: string): { value: number | null; error?: string } {
  const cleaned = raw.replace(/[₹,\s]/g, '').trim();
  if (cleaned === '') {
    return { value: null, error: 'Value is required' };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    if (/^-\d/.test(cleaned)) {
      return { value: null, error: 'Negative amounts are not allowed' };
    }
    return { value: null, error: 'Enter a valid amount (up to 2 decimal places)' };
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return { value: null, error: 'Amount is out of range' };
  }

  return { value: fromPaise(toPaise(parsed)) };
}

/**
 * Pure JavaScript accounting calculation engine (accurate to the paise).
 */
export function calculateVerification(
  entry: ConfirmedHisaabEntry,
  formula: AccountingFormula = STANDARD_SHOP_FORMULA
): CalculationResult {
  const entryPaise: Record<NumericFieldKey, number> = {
    sales: toPaise(entry.sales),
    commissionsGiven: toPaise(entry.commissionsGiven),
    upiPayment: toPaise(entry.upiPayment),
    cashGivenToSuppliers: toPaise(entry.cashGivenToSuppliers),
    previousCash: toPaise(entry.previousCash),
    balanceCash: toPaise(entry.balanceCash),
  };

  const expectedPaise = formula.calculateExpectedPaise(entryPaise);
  const writtenPaise = entryPaise.balanceCash;
  const differencePaise = writtenPaise - expectedPaise;

  let status: VerificationStatus;
  if (differencePaise === 0) {
    status = 'MATCHED';
  } else if (differencePaise < 0) {
    status = 'SHORT';
  } else {
    status = 'EXCESS';
  }

  return {
    expectedBalanceCash: fromPaise(expectedPaise),
    writtenBalanceCash: fromPaise(writtenPaise),
    difference: fromPaise(differencePaise),
    status,
    formulaId: formula.id,
    formulaName: formula.name,
    formulaExpression: formula.expression,
  };
}

export function formatINR(
  amount: number,
  options: { showPlusSign?: boolean; absolute?: boolean } = {}
): string {
  const value = options.absolute ? Math.abs(amount) : amount;
  const isNegative = value < 0;
  const absValue = Math.abs(value);

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(absValue);

  if (isNegative) {
    return `-₹${formatted}`;
  }
  if (options.showPlusSign && value > 0) {
    return `+₹${formatted}`;
  }
  return `₹${formatted}`;
}

export function getTodayISODate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const [, y, m, d] = match;
  const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(dateObj.getTime())) return isoDate;

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

export function formatTodayHeader(): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function getStatusMeta(status: VerificationStatus): {
  label: string;
  description: string;
  badgeClass: string;
  panelClass: string;
  textClass: string;
} {
  switch (status) {
    case 'MATCHED':
      return {
        label: 'Account Matched',
        description: 'Recorded cash balance matches the expected cash balance.',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        panelClass: 'bg-emerald-50/70 border-emerald-200',
        textClass: 'text-emerald-800',
      };
    case 'SHORT':
      return {
        label: 'Cash Short',
        description: 'Recorded cash balance is lower than the expected cash balance.',
        badgeClass: 'bg-red-50 text-red-800 border-red-200',
        panelClass: 'bg-red-50/70 border-red-200',
        textClass: 'text-red-800',
      };
    case 'EXCESS':
      return {
        label: 'Cash Excess',
        description: 'Recorded cash balance is higher than the expected cash balance.',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        panelClass: 'bg-amber-50/70 border-amber-200',
        textClass: 'text-amber-800',
      };
  }
}

export const FIELD_METADATA: Array<{
  key: NumericFieldKey;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  {
    key: 'sales',
    label: 'Total Sales',
    shortLabel: 'Sales',
    hint: 'Gross daily sales (Bikri)',
  },
  {
    key: 'commissionsGiven',
    label: 'Commissions Given',
    shortLabel: 'Commissions',
    hint: 'Brokerage or dalali paid out',
  },
  {
    key: 'upiPayment',
    label: 'UPI Payment',
    shortLabel: 'UPI Payments',
    hint: 'Digital receipts (GPay, PhonePe, Paytm)',
  },
  {
    key: 'cashGivenToSuppliers',
    label: 'Cash Given to Suppliers',
    shortLabel: 'Supplier Cash',
    hint: 'Cash paid to parties or vendors',
  },
  {
    key: 'previousCash',
    label: 'Previous Cash',
    shortLabel: 'Previous Cash',
    hint: 'Opening cash in counter/galla',
  },
  {
    key: 'balanceCash',
    label: 'Written Balance Cash',
    shortLabel: 'Written Balance',
    hint: 'Closing cash recorded in notebook',
  },
];
