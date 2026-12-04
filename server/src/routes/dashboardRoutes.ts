import express from 'express';
import { getDashboardStats } from '../controllers/dashboardController';

const router = express.Router();

router.route('/').get(getDashboardStats);

export default router;
