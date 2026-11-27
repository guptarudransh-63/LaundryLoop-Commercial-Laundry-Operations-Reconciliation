import { Request } from 'express';

export type UserRole = 
  | 'admin'
  | 'manager'
  | 'intake'
  | 'processing'
  | 'qc'
  | 'dispatch'
  | 'accounts'
  | 'client';

export interface IUserPayload {
  userId: string;
  email: string;
  role: UserRole;
  workspaceId: string;
  clientId?: string;
  name: string;
}

export interface AuthenticatedRequest extends Request {
  user?: IUserPayload;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}
