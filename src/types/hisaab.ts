export type NumericFieldKey =
  | 'sales'
  | 'commissionsGiven'
  | 'upiPayment'
  | 'cashGivenToSuppliers'
  | 'previousCash'
  | 'balanceCash';

export type HisaabFieldKey = 'date' | NumericFieldKey;

export interface ExtractedField<T> {
  value: T | null;
  rawText?: string;
  needsConfirmation: boolean;
  note?: string;
}

export interface ExtractedHisaab {
  date: ExtractedField<string>;
  sales: ExtractedField<number>;
  commissionsGiven: ExtractedField<number>;
  upiPayment: ExtractedField<number>;
  cashGivenToSuppliers: ExtractedField<number>;
  previousCash: ExtractedField<number>;
  balanceCash: ExtractedField<number>;
}

export interface ConfirmedHisaabEntry {
  date: string;
  sales: number;
  commissionsGiven: number;
  upiPayment: number;
  cashGivenToSuppliers: number;
  previousCash: number;
  balanceCash: number;
}

export type VerificationStatus = 'MATCHED' | 'SHORT' | 'EXCESS';

export interface CalculationResult {
  expectedBalanceCash: number;
  writtenBalanceCash: number;
  difference: number;
  status: VerificationStatus;
  formulaId: string;
  formulaName: string;
  formulaExpression: string;
}

export interface HisaabReport {
  id: string;
  createdAt: string;
  updatedAt: string;
  entry: ConfirmedHisaabEntry;
  calculation: CalculationResult;
  source: 'ai' | 'manual';
}

export type AppPage = 'dashboard' | 'upload' | 'report' | 'history';
