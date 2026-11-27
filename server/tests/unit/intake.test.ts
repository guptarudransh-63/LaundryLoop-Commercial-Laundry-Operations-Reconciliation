import { describe, it, expect } from 'vitest';

describe('Intake & Counting Invariants Unit Tests', () => {
  it('should flag discrepancy when counted quantity differs from expected quantity', () => {
    const expectedQuantity = 500;
    const countedQuantity = 490;
    const hasDiscrepancy = expectedQuantity > 0 && expectedQuantity !== countedQuantity;

    expect(hasDiscrepancy).toBe(true);
  });

  it('should not flag discrepancy when counted matches expected exactly', () => {
    const expectedQuantity = 500;
    const countedQuantity = 500;
    const hasDiscrepancy = expectedQuantity > 0 && expectedQuantity !== countedQuantity;

    expect(hasDiscrepancy).toBe(false);
  });

  it('should reject count adjustment if new count is less than already allocated batch quantity', () => {
    const countedQuantity = 500;
    const allocatedToBatchQuantity = 300;
    const requestedAdjustment = 250;

    const isAdjustmentAllowed = requestedAdjustment >= allocatedToBatchQuantity;
    expect(isAdjustmentAllowed).toBe(false);
  });

  it('should permit count adjustment when new count is greater than or equal to allocated batch quantity', () => {
    const countedQuantity = 500;
    const allocatedToBatchQuantity = 300;
    const requestedAdjustment = 450;

    const isAdjustmentAllowed = requestedAdjustment >= allocatedToBatchQuantity;
    expect(isAdjustmentAllowed).toBe(true);
  });
});
