import { Router } from 'express';
import {
  getCategories,
  createCategory,
  createCollection,
  getCollections,
  getCollectionById,
  registerBag,
  getBags,
  recordItemCount,
  adjustItemCount,
} from '../controllers/intakeController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

// Categories
router.get('/categories', getCategories);
router.post('/categories', requireRoles('admin', 'manager'), createCategory);

// Collections
router.get('/collections', getCollections);
router.get('/collections/:id', getCollectionById);
router.post('/collections', requireRoles('admin', 'manager', 'intake'), createCollection);

// Bags
router.get('/bags', getBags);
router.post('/bags', requireRoles('admin', 'manager', 'intake'), registerBag);

// Item Counts
router.post('/counts', requireRoles('admin', 'manager', 'intake'), recordItemCount);
router.patch('/counts/:id/adjust', requireRoles('admin', 'manager', 'intake'), adjustItemCount);

export default router;
