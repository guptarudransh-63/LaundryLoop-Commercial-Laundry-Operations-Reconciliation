export type UserRole = 
  | 'admin'
  | 'manager'
  | 'intake'
  | 'processing'
  | 'qc'
  | 'dispatch'
  | 'accounts'
  | 'client';

export interface User {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  workspaceId: string;
  clientId?: string;
  phone?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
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
