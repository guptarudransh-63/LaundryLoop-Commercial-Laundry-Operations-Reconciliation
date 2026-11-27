import { Router } from 'express';
import {
  getClients,
  getClientById,
  createClient,
  updateClient,
  archiveClient,
  addClientLocation,
  getClientLocations,
} from '../controllers/clientController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/', getClients);
router.get('/:id', getClientById);
router.post('/', requireRoles('admin', 'manager'), createClient);
router.put('/:id', requireRoles('admin', 'manager'), updateClient);
router.delete('/:id/archive', requireRoles('admin', 'manager'), archiveClient);

router.post('/:id/locations', requireRoles('admin', 'manager'), addClientLocation);
router.get('/:id/locations', getClientLocations);

export default router;
