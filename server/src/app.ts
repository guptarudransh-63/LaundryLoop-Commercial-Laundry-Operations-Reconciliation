import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { ENV } from './config/env.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { sendError } from './utils/response.js';

import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import clientRoutes from './routes/clientRoutes.js';
import intakeRoutes from './routes/intakeRoutes.js';
import processingRoutes from './routes/processingRoutes.js';
import qcRoutes from './routes/qcRoutes.js';
import dispatchRoutes from './routes/dispatchRoutes.js';
import reconciliationRoutes from './routes/reconciliationRoutes.js';
import billingRoutes from './routes/billingRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { setupSwagger } from './config/swagger.js';

export const createApp = () => {
  const app = express();

  // Swagger Documentation
  setupSwagger(app);

  // Security Headers
  app.use(helmet());

  // CORS
  app.use(
    cors({
      origin: [ENV.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Request Logging
  if (ENV.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Rate Limiting (relaxed in development/test)
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: ENV.NODE_ENV === 'test' ? 5000 : 1000,
    message: { success: false, error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', limiter);

  // Body Parsing
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Routes
  app.use('/api/v1', healthRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/clients', clientRoutes);
  app.use('/api/v1/intake', intakeRoutes);
  app.use('/api/v1/processing', processingRoutes);
  app.use('/api/v1/qc', qcRoutes);
  app.use('/api/v1/dispatches', dispatchRoutes);
  app.use('/api/v1/reconciliation', reconciliationRoutes);
  app.use('/api/v1/billing', billingRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);

  // Root endpoint
  app.get('/', (req: Request, res: Response) => {
    res.json({
      name: 'LaundryLoop API',
      version: '1.0.0',
      status: 'operational',
      docs: '/api/docs',
    });
  });

  // 404 Handler
  app.use((req: Request, res: Response) => {
    sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
  });

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};
