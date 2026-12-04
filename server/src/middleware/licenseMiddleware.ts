import { Request, Response, NextFunction } from 'express';
import User from '../models/User';

interface AuthRequest extends Request {
    user?: {
        id: string;
        role: string;
        clinicId: string;
        username: string;
    };
}

export const checkLicense = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            console.warn(`[LicenseMiddleware] 401: User not found in DB for ID: ${req.user.id}`);
            return res.status(401).json({
                message: 'Session expired or account not found. Please login again.',
                debug: 'LicenseMiddleware: UserNotFound'
            });
        }
        console.log(`[LicenseMiddleware] User found: ${user.username}, Plan: ${user.plan}`);

        // 1. Check if user even has a plan
        if (!user.plan) {
            return res.status(403).json({
                message: 'No active license found. Please activate your product.',
                errorCode: 'NO_LICENSE'
            });
        }

        // 2. Check Expiry for Yearly plans
        if (user.plan === 'YEARLY' && user.licenseExpiresAt) {
            const now = new Date();
            if (now > user.licenseExpiresAt) {
                return res.status(403).json({
                    message: 'Your yearly subscription has expired. Please renew your license.',
                    errorCode: 'LICENSE_EXPIRED',
                    expiresAt: user.licenseExpiresAt
                });
            }
        }

        // Lifetime has no constraints for now
        next();
    } catch (error) {
        res.status(500).json({ message: 'License verification error', error: (error as Error).message });
    }
};
