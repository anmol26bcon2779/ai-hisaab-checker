import { describe, expect, it } from 'vitest';
import { sanitizeExtractedHisaab } from '../geminiVision';

describe('sanitizeExtractedHisaab', () => {
  it('never assumes missing or unreadable numbers are zero', () => {
    const sanitized = sanitizeExtractedHisaab({
      date: { value: null, rawText: '6/12', needsConfirmation: true },
      sales: { value: 14500.5, rawText: '14,500.50', needsConfirmation: false },
      commissionsGiven: { value: 0, needsConfirmation: true }, // suspicious 0 without rawText
      upiPayment: { value: null, needsConfirmation: true, note: 'Smudged ink' },
      cashGivenToSuppliers: { value: 0, rawText: 'Nil', needsConfirmation: false },
      previousCash: { value: 1200, needsConfirmation: false },
      balanceCash: undefined,
    });

    expect(sanitized.date.value).toBeNull();
    expect(sanitized.date.needsConfirmation).toBe(true);
    expect(sanitized.sales.value).toBe(14500.5);
    expect(sanitized.commissionsGiven.value).toBeNull();
    expect(sanitized.commissionsGiven.needsConfirmation).toBe(true);
    expect(sanitized.upiPayment.value).toBeNull();
    expect(sanitized.cashGivenToSuppliers.value).toBe(0);
    expect(sanitized.balanceCash.value).toBeNull();
    expect(sanitized.balanceCash.needsConfirmation).toBe(true);
  });

  it('accepts valid ISO dates and rejects invalid calendar dates', () => {
    const valid = sanitizeExtractedHisaab({
      date: { value: '2026-12-06', needsConfirmation: false },
    });
    expect(valid.date.value).toBe('2026-12-06');
    expect(valid.date.needsConfirmation).toBe(false);

    const invalid = sanitizeExtractedHisaab({
      date: { value: '2026-02-31', needsConfirmation: false },
    });
    expect(invalid.date.value).toBeNull();
    expect(invalid.date.needsConfirmation).toBe(true);
  });
});
