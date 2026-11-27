import { Router } from 'express';
import {
  generateStatement,
  getStatements,
  getStatementById,
  recordResolution,
  exportStatementCsv,
} from '../controllers/reconciliationController.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireRoles } from '../middlewares/rbac.js';

const router = Router();

router.use(requireAuth);

router.get('/', getStatements);
router.get('/:id', getStatementById);
router.get('/:id/export-csv', exportStatementCsv);
router.post('/generate', requireRoles('admin', 'manager', 'accounts'), generateStatement);
router.post('/resolve', requireRoles('admin', 'manager', 'accounts'), recordResolution);

export default router;
