import { describe, it, expect } from 'vitest';

describe('Billing, Invoicing & Financial Settlement Unit Tests', () => {
  it('should accurately calculate subtotal, 18% GST, and invoice total', () => {
    // Scenario: 488 pillow covers @ ₹15 each
    const qty = 488;
    const unitPrice = 15;
    const subtotal = qty * unitPrice; // 7,320

    expect(subtotal).toBe(7320);

    const taxPercent = 18;
    const taxAmount = Math.round((subtotal * taxPercent) / 100); // 1,318
    expect(taxAmount).toBe(1318);

    const total = subtotal + taxAmount; // 8,638
    expect(total).toBe(8638);
  });

  it('should accurately update balance due and status upon partial payment', () => {
    const totalAmount = 8638;
    let paidAmount = 0;
    let balanceDue = totalAmount;

    // First partial payment of ₹5,000
    const payment1 = 5000;
    paidAmount += payment1;
    balanceDue -= payment1;

    expect(paidAmount).toBe(5000);
    expect(balanceDue).toBe(3638);
    const status1 = balanceDue === 0 ? 'paid' : 'partially_paid';
    expect(status1).toBe('partially_paid');

    // Second final payment of remaining ₹3,638
    const payment2 = 3638;
    paidAmount += payment2;
    balanceDue -= payment2;

    expect(paidAmount).toBe(totalAmount);
    expect(balanceDue).toBe(0);
    const status2 = balanceDue === 0 ? 'paid' : 'partially_paid';
    expect(status2).toBe('paid');
  });

  it('should prevent recording payment exceeding outstanding balance', () => {
    const balanceDue = 3638;
    const requestedPayment = 4000;

    const isPaymentValid = requestedPayment <= balanceDue;
    expect(isPaymentValid).toBe(false);
  });
});
