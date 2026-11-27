import { describe, it, expect, vi } from 'vitest';
import { requireRoles, enforceClientIsolation } from '../../src/middlewares/rbac.js';
import { AuthenticatedRequest, UserRole } from '../../src/types/index.js';

describe('RBAC & Role Isolation Unit Tests', () => {
  const mockResponse = () => {
    const res: any = {};
    res.status = vi.fn().mockReturnValue(res);
    res.json = vi.fn().mockReturnValue(res);
    return res;
  };

  it('should always permit admin role regardless of specific role requirements', () => {
    const req: Partial<AuthenticatedRequest> = {
      user: {
        userId: '123',
        email: 'admin@laundryloop.internal',
        role: 'admin',
        workspaceId: 'ws-1',
        name: 'Owner Admin',
      },
    };
    const res = mockResponse();
    const next = vi.fn();

    const middleware = requireRoles('dispatch', 'accounts');
    middleware(req as AuthenticatedRequest, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should permit authorized role matching requirement', () => {
    const req: Partial<AuthenticatedRequest> = {
      user: {
        userId: '456',
        email: 'qc@laundryloop.internal',
        role: 'qc',
        workspaceId: 'ws-1',
        name: 'QC Inspector',
      },
    };
    const res = mockResponse();
    const next = vi.fn();

    const middleware = requireRoles('qc', 'manager');
    middleware(req as AuthenticatedRequest, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject unauthorized role with 403 Forbidden', () => {
    const req: Partial<AuthenticatedRequest> = {
      user: {
        userId: '789',
        email: 'intake@laundryloop.internal',
        role: 'intake',
        workspaceId: 'ws-1',
        name: 'Intake Staff',
      },
    };
    const res = mockResponse();
    const next = vi.fn();

    const middleware = requireRoles('accounts');
    middleware(req as AuthenticatedRequest, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('should reject client role if clientId is missing', () => {
    const req: Partial<AuthenticatedRequest> = {
      user: {
        userId: '999',
        email: 'client@external.com',
        role: 'client',
        workspaceId: 'ws-1',
        name: 'Client User',
        // clientId missing
      },
    };
    const res = mockResponse();
    const next = vi.fn();

    enforceClientIsolation(req as AuthenticatedRequest, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('should allow client role when associated with a valid clientId', () => {
    const req: Partial<AuthenticatedRequest> = {
      user: {
        userId: '999',
        email: 'client@external.com',
        role: 'client',
        workspaceId: 'ws-1',
        clientId: 'client-hostel-101',
        name: 'Client User',
      },
    };
    const res = mockResponse();
    const next = vi.fn();

    enforceClientIsolation(req as AuthenticatedRequest, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});
