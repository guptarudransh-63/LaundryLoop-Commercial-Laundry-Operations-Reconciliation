import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Workspace } from '../models/Workspace.js';
import { signToken } from '../utils/jwt.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { AuthenticatedRequest } from '../types/index.js';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z
    .enum(['admin', 'manager', 'intake', 'processing', 'qc', 'dispatch', 'accounts', 'client'])
    .default('intake'),
  workspaceCode: z.string().optional(),
  clientId: z.string().optional(),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = registerSchema.parse(req.body);

    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      sendError(res, 'An account with this email address already exists.', 409);
      return;
    }

    // Find or create workspace
    let workspace = await Workspace.findOne(
      data.workspaceCode ? { code: data.workspaceCode.toUpperCase() } : {}
    );

    if (!workspace) {
      workspace = await Workspace.create({
        name: 'LaundryLoop Hub',
        code: data.workspaceCode ? data.workspaceCode.toUpperCase() : 'LL-MAIN',
        settings: {
          currency: 'INR',
          defaultGstPercent: 18,
          allowPartialDeliveries: true,
          requireClientSignature: false,
        },
      });
    }

    const user = new User({
      name: data.name,
      email: data.email,
      passwordHash: data.password, // will be hashed by pre-save hook
      role: data.role,
      workspaceId: workspace._id,
      clientId: data.clientId || null,
      phone: data.phone,
    });

    await user.save();

    const payload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      workspaceId: workspace._id.toString(),
      clientId: user.clientId?.toString(),
      name: user.name,
    };

    const token = signToken(payload);

    sendSuccess(
      res,
      {
        user: payload,
        token,
      },
      'User registered successfully.',
      201
    );
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await User.findOne({ email });
    if (!user) {
      sendError(res, 'Invalid email or password.', 401);
      return;
    }

    if (!user.isActive) {
      sendError(res, 'This account has been deactivated. Please contact an administrator.', 403);
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      sendError(res, 'Invalid email or password.', 401);
      return;
    }

    user.lastLogin = new Date();
    await user.save();

    const payload = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId.toString(),
      clientId: user.clientId?.toString(),
      name: user.name,
    };

    const token = signToken(payload);

    sendSuccess(
      res,
      {
        user: payload,
        token,
      },
      'Login successful.'
    );
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      sendError(res, 'Unauthorized.', 401);
      return;
    }

    const user = await User.findById(req.user.userId)
      .select('-passwordHash')
      .populate('workspaceId')
      .populate('clientId');

    if (!user) {
      sendError(res, 'User account not found.', 404);
      return;
    }

    sendSuccess(res, user, 'Current user profile retrieved.');
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {
  sendSuccess(res, null, 'Logged out successfully.');
};
