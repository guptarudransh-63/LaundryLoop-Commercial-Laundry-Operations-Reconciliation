import { Router } from 'express';
import {
  createDispatch,
  addItemToDispatch,
  markDispatched,
  recordDeliveryConfirmation,
  getDispatches,
  getDispatchById,
} from '../controllers/dispatchController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/', getDispatches);
router.get('/:id', getDispatchById);
router.post('/', requireRoles('admin', 'manager', 'dispatch'), createDispatch);
router.post('/:id/items', requireRoles('admin', 'manager', 'dispatch'), addItemToDispatch);
router.patch('/:id/depart', requireRoles('admin', 'manager', 'dispatch'), markDispatched);
router.post('/:id/confirm', recordDeliveryConfirmation); // Accessible to client portal or staff

export default router;
