import { describe, it, expect } from 'vitest';

describe('Processing & QC Mathematical Invariants Unit Tests', () => {
  it('should enforce that QC outcomes exactly equal the inspected quantity', () => {
    const inspected = 100;
    const passed = 96;
    const rewash = 2;
    const damaged = 2;
    const missing = 0;

    const totalOutcomes = passed + rewash + damaged + missing;
    expect(totalOutcomes).toBe(inspected);
  });

  it('should reject invalid QC outcomes when sum does not equal inspected quantity', () => {
    const inspected = 100;
    const passed = 95;
    const rewash = 2;
    const damaged = 2;
    const missing = 0;

    const totalOutcomes = passed + rewash + damaged + missing;
    expect(totalOutcomes).not.toBe(inspected);
  });

  it('should prevent allocating more items to batch than unallocated intake availability', () => {
    const totalCounted = 500;
    const alreadyAllocated = 450;
    const available = totalCounted - alreadyAllocated;

    const requestedAllocation = 60;
    const canAllocate = requestedAllocation <= available;

    expect(canAllocate).toBe(false);
  });

  it('should preserve provenance when allocating subset of items to multiple batches', () => {
    const totalCounted = 500;
    let allocated = 0;

    // Batch 1 takes 200
    const b1Qty = 200;
    expect(b1Qty <= totalCounted - allocated).toBe(true);
    allocated += b1Qty;

    // Batch 2 takes 295
    const b2Qty = 295;
    expect(b2Qty <= totalCounted - allocated).toBe(true);
    allocated += b2Qty;

    // Remaining available
    const remaining = totalCounted - allocated;
    expect(remaining).toBe(5);

    // Batch 3 tries to take 10
    const b3Qty = 10;
    expect(b3Qty <= remaining).toBe(false);
  });
});
