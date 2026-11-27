import { Router } from 'express';
import {
  createBatch,
  getBatches,
  getBatchById,
  allocateItemsToBatch,
  updateBatchStatus,
} from '../controllers/processingController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/batches', getBatches);
router.get('/batches/:id', getBatchById);
router.post('/batches', requireRoles('admin', 'manager', 'processing'), createBatch);
router.post('/batches/:id/allocate', requireRoles('admin', 'manager', 'processing'), allocateItemsToBatch);
router.patch('/batches/:id/status', requireRoles('admin', 'manager', 'processing'), updateBatchStatus);

export default router;
