import { describe, expect, it } from 'vitest';
import {
  calculateVerification,
  formatINR,
  parseRupeeInput,
} from '../accounting';

describe('accounting calculation engine', () => {
  it('calculates exact Account Matched status down to paise without floating-point drift', () => {
    const result = calculateVerification({
      date: '2026-12-06',
      sales: 12500.3,
      commissionsGiven: 150.1,
      upiPayment: 3200.05,
      cashGivenToSuppliers: 2000.0,
      previousCash: 500.25,
      balanceCash: 7650.4,
    });

    expect(result.expectedBalanceCash).toBe(7650.4);
    expect(result.writtenBalanceCash).toBe(7650.4);
    expect(result.difference).toBe(0);
    expect(result.status).toBe('MATCHED');
  });

  it('detects Cash Short accurately when written balance is less than expected', () => {
    const result = calculateVerification({
      date: '2026-12-06',
      sales: 10000,
      commissionsGiven: 200,
      upiPayment: 2500,
      cashGivenToSuppliers: 1500,
      previousCash: 1000,
      balanceCash: 6549.75,
    });

    expect(result.expectedBalanceCash).toBe(6800);
    expect(result.difference).toBe(-250.25);
    expect(result.status).toBe('SHORT');
  });

  it('detects Cash Excess accurately when written balance exceeds expected', () => {
    const result = calculateVerification({
      date: '2026-12-06',
      sales: 8500.5,
      commissionsGiven: 0,
      upiPayment: 1200.25,
      cashGivenToSuppliers: 800,
      previousCash: 400,
      balanceCash: 7020.25,
    });

    expect(result.expectedBalanceCash).toBe(6900.25);
    expect(result.difference).toBe(120);
    expect(result.status).toBe('EXCESS');
  });

  it('validates rupee inputs cleanly', () => {
    expect(parseRupeeInput('1,250.50')).toEqual({ value: 1250.5 });
    expect(parseRupeeInput('₹ 0')).toEqual({ value: 0 });
    expect(parseRupeeInput('').value).toBeNull();
    expect(parseRupeeInput('-10').value).toBeNull();
    expect(parseRupeeInput('12.345').value).toBeNull();
  });

  it('formats Indian Rupees with Indian grouping and paise', () => {
    expect(formatINR(125000.5)).toBe('₹1,25,000.50');
    expect(formatINR(-250.25)).toBe('-₹250.25');
    expect(formatINR(120, { showPlusSign: true })).toBe('+₹120.00');
  });
});
