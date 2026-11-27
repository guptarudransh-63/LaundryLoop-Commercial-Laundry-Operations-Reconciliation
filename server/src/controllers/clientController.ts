import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { Client } from '../models/Client.js';
import { ClientLocation } from '../models/ClientLocation.js';
import { PricingPlan } from '../models/PricingPlan.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

const clientSchema = z.object({
  organizationName: z.string().min(2),
  clientCode: z.string().min(2),
  organizationType: z.enum(['hostel', 'hotel', 'hospital', 'college', 'restaurant', 'corporate', 'other']),
  contactPerson: z.string().min(2),
  contactPhone: z.string().min(5),
  contactEmail: z.string().email(),
  billingAddress: z.object({
    street: z.string().optional().default(''),
    city: z.string().optional().default(''),
    state: z.string().optional().default(''),
    pincode: z.string().optional().default(''),
  }).optional(),
  gstin: z.string().optional(),
  billingFrequency: z.enum(['daily', 'weekly', 'biweekly', 'monthly']).default('monthly'),
  paymentTermsDays: z.number().default(30),
  serviceNotes: z.string().optional(),
});

const locationSchema = z.object({
  locationName: z.string().min(2),
  locationCode: z.string().min(1),
  address: z.string().min(3),
  contactPerson: z.string().optional(),
  contactPhone: z.string().optional(),
  notes: z.string().optional(),
});

export const getClients = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { search, type, status, page = 1, limit = 50 } = req.query;
    const query: any = { workspaceId: req.user!.workspaceId };

    if (req.user!.role === 'client') {
      query._id = req.user!.clientId;
    } else {
      if (status) query.status = status;
      if (type) query.organizationType = type;
      if (search) {
        query.$or = [
          { organizationName: { $regex: search, $options: 'i' } },
          { clientCode: { $regex: search, $options: 'i' } },
          { contactPerson: { $regex: search, $options: 'i' } },
        ];
      }
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [clients, total] = await Promise.all([
      Client.find(query)
        .populate('pricingPlanId')
        .sort({ organizationName: 1 })
        .skip(skip)
        .limit(Number(limit)),
      Client.countDocuments(query),
    ]);

    sendSuccess(res, clients, 'Clients retrieved', 200, {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    next(error);
  }
};

export const getClientById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (req.user!.role === 'client' && req.user!.clientId !== id) {
      sendError(res, 'Access forbidden to records outside your organization.', 403);
      return;
    }

    const client = await Client.findOne({
      _id: id,
      workspaceId: req.user!.workspaceId,
    }).populate('pricingPlanId');

    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    const locations = await ClientLocation.find({
      clientId: client._id,
      workspaceId: req.user!.workspaceId,
      isActive: true,
    });

    sendSuccess(res, { client, locations }, 'Client details retrieved');
  } catch (error) {
    next(error);
  }
};

export const createClient = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = clientSchema.parse(req.body);

    const existing = await Client.findOne({
      workspaceId: req.user!.workspaceId,
      clientCode: data.clientCode.toUpperCase(),
    });

    if (existing) {
      sendError(res, `Client code '${data.clientCode}' is already registered in this workspace.`, 409);
      return;
    }

    const client = new Client({
      ...data,
      clientCode: data.clientCode.toUpperCase(),
      workspaceId: req.user!.workspaceId,
    });

    await client.save();

    // Create default main location for this client
    await ClientLocation.create({
      workspaceId: req.user!.workspaceId,
      clientId: client._id,
      locationName: `${client.organizationName} - Main Property`,
      locationCode: 'MAIN',
      address: data.billingAddress?.street || 'Main Campus',
      contactPerson: data.contactPerson,
      contactPhone: data.contactPhone,
    });

    sendSuccess(res, client, 'Client created successfully with default location.', 201);
  } catch (error) {
    next(error);
  }
};

export const updateClient = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOne({ _id: id, workspaceId: req.user!.workspaceId });

    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    Object.assign(client, req.body);
    await client.save();

    sendSuccess(res, client, 'Client updated successfully.');
  } catch (error) {
    next(error);
  }
};

export const archiveClient = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const client = await Client.findOne({ _id: id, workspaceId: req.user!.workspaceId });

    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    // Historical records preserved, status updated
    client.status = 'archived';
    await client.save();

    sendSuccess(res, client, 'Client archived successfully. Historical operational data preserved.');
  } catch (error) {
    next(error);
  }
};

export const addClientLocation = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params; // client id
    const data = locationSchema.parse(req.body);

    const client = await Client.findOne({ _id: id, workspaceId: req.user!.workspaceId });
    if (!client) {
      sendError(res, 'Client not found.', 404);
      return;
    }

    const location = await ClientLocation.create({
      ...data,
      locationCode: data.locationCode.toUpperCase(),
      clientId: client._id,
      workspaceId: req.user!.workspaceId,
    });

    sendSuccess(res, location, 'Client location created successfully.', 201);
  } catch (error) {
    next(error);
  }
};

export const getClientLocations = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const locations = await ClientLocation.find({
      clientId: id,
      workspaceId: req.user!.workspaceId,
      isActive: true,
    });

    sendSuccess(res, locations, 'Client locations retrieved.');
  } catch (error) {
    next(error);
  }
};
