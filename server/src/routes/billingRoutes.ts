import { Router } from 'express';
import {
  previewInvoice,
  generateInvoice,
  recordPayment,
  getInvoices,
  getInvoiceById,
} from '../controllers/billingController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/', getInvoices);
router.get('/:id', getInvoiceById);
router.post('/preview', requireRoles('admin', 'manager', 'accounts'), previewInvoice);
router.post('/generate', requireRoles('admin', 'manager', 'accounts'), generateInvoice);
router.post('/payments', requireRoles('admin', 'manager', 'accounts'), recordPayment);

export default router;
