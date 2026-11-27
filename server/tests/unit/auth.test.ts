import { describe, it, expect } from 'vitest';
import bcrypt from 'bcryptjs';
import { signToken, verifyToken } from '../../src/utils/jwt.js';
import { IUserPayload } from '../../src/types/index.js';

describe('Auth & Cryptography Unit Tests', () => {
  it('should securely hash and verify passwords using bcrypt', async () => {
    const plain = 'StrongOperationsSecret123!';
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(plain, salt);

    expect(hash).not.toBe(plain);
    expect(await bcrypt.compare(plain, hash)).toBe(true);
    expect(await bcrypt.compare('WrongPassword', hash)).toBe(false);
  });

  it('should correctly sign and verify JWT tokens with user payload', () => {
    const payload: IUserPayload = {
      userId: '60d0fe4f5311236168a109ca',
      email: 'intake@laundryloop.internal',
      role: 'intake',
      workspaceId: '60d0fe4f5311236168a109cb',
      name: 'Intake Operator',
    };

    const token = signToken(payload);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');

    const decoded = verifyToken(token);
    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
    expect(decoded.workspaceId).toBe(payload.workspaceId);
    expect(decoded.name).toBe(payload.name);
  });

  it('should throw error when verifying invalid or tampered JWT', () => {
    expect(() => verifyToken('invalid.tampered.token')).toThrow();
  });
});
