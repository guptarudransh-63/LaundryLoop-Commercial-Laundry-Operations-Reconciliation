import { Router } from 'express';
import {
  recordInspection,
  getInspections,
  getExceptions,
} from '../controllers/qcController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/inspections', getInspections);
router.post('/inspections', requireRoles('admin', 'manager', 'qc'), recordInspection);
router.get('/exceptions', getExceptions);

export default router;
