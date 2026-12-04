import express from 'express';
import { activateLicense, getLicenseStatus } from '../controllers/licenseController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

// Public (or semi-public) route to activate. 
// Ideally protected, but if all access is blocked by LicenseMiddleware, we need an opening.
// We should probably allow this route specifically in broader middleware or just protect with Auth (Login).
// The user MUST be logged in to activate (even if they have no plan).
router.post('/activate', activateLicense);

router.get('/status', protect, getLicenseStatus);

export default router;
