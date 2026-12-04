import express from 'express';
import { createBackup, restoreBackup, getBackups } from '../controllers/databaseController';
import { protect, admin } from '../middleware/authMiddleware';

const router = express.Router();

// Only admins should be able to backup/restore
router.post('/backup', protect, admin, createBackup);
router.post('/restore', protect, admin, restoreBackup);
router.get('/backups', protect, admin, getBackups);

export default router;
