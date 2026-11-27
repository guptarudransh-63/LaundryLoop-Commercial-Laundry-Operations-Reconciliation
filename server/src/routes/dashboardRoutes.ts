import { Router } from 'express';
import { getDashboardSummary, getReportsData } from '../controllers/dashboardController.js';
import { requireAuth } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', getDashboardSummary);
router.get('/reports', getReportsData);

export default router;
