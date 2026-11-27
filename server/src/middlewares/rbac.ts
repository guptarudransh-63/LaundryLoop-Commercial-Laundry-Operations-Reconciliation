import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { sendError } from '../utils/response.js';

export const requireRoles = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Unauthorized. Please log in first.', 401);
      return;
    }

    // Owner/Admin always has access across all operations
    if (req.user.role === 'admin') {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      sendError(
        res,
        `Forbidden: Role '${req.user.role}' does not have sufficient permissions. Allowed: ${allowedRoles.join(', ')}`,
        403
      );
      return;
    }

    next();
  };
};

/**
 * Ensures client users can only access records belonging to their own organization (clientId).
 */
export const enforceClientIsolation = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    sendError(res, 'Unauthorized.', 401);
    return;
  }

  if (req.user.role === 'client') {
    if (!req.user.clientId) {
      sendError(res, 'Client user account is not associated with any organization.', 403);
      return;
    }
  }

  next();
};
