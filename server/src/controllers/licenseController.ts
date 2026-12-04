import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import ActivationCode, { IActivationCode } from '../models/ActivationCode';
import mongoose from 'mongoose';
import { generateLicenseToken } from '../utils/licenseUtils';

const SECRET_KEY = process.env.LICENSE_SECRET || 'YOUR_SECURE_STATIC_SECRET_KEY_HERE_CHANGE_THIS';

export const activateLicense = async (req: Request, res: Response) => {
    try {
        const { licenseKey } = req.body;

        if (!licenseKey) {
            return res.status(400).json({ message: 'Activation code is required' });
        }

        // 1. Find the activation code record
        const codeDoc = await ActivationCode.findOne({ code: licenseKey, used: false });
        if (!codeDoc) {
            return res.status(400).json({ message: 'Invalid or already used activation code' });
        }

        // 2. Identify the user to activate
        let user;
        if ((req as any).user && (req as any).user.id) {
            user = await User.findById((req as any).user.id);
        } else {
            // Fallback: Use the first admin if not logged in (Offline single-tenant scenario)
            user = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 });
        }

        if (!user) {
            return res.status(404).json({ message: 'No admin user found to activate. Please register first.' });
        }

        // 3. Determine expiration
        let licenseExpiresAt: Date | undefined;
        if (codeDoc.plan === 'YEARLY') {
            licenseExpiresAt = new Date();
            licenseExpiresAt.setFullYear(licenseExpiresAt.getFullYear() + 1);
        }

        // 4. Update User
        user.plan = codeDoc.plan;
        user.licenseExpiresAt = licenseExpiresAt;
        await user.save();

        // 5. Mark code as used
        codeDoc.used = true;
        codeDoc.usedBy = user._id as any;
        codeDoc.activatedAt = new Date();
        codeDoc.expiresAt = licenseExpiresAt;
        await codeDoc.save();

        // 6. Generate JWT License Token for local offline storage
        const licenseToken = generateLicenseToken({
            userId: (user._id as any).toString(),
            email: user.email || user.username,
            plan: user.plan as 'YEARLY' | 'LIFETIME',
            expiresAt: user.licenseExpiresAt
        });

        console.log(`[LicenseController] Activated ${user.username} with ${codeDoc.plan} plan via code ${licenseKey}`);

        return res.status(200).json({
            success: true,
            message: 'License activated successfully',
            plan: user.plan,
            expiresAt: user.licenseExpiresAt,
            licenseToken // Return this for client-side local caching (Electron)
        });

    } catch (error) {
        console.error('Activation Error:', error);
        return res.status(500).json({ message: 'Internal Server Error during activation' });
    }
};

export const getLicenseStatus = async (req: Request, res: Response) => {
    try {
        if (!(req as any).user) return res.status(401).json({ message: 'Unauthorized' });

        const user = await User.findById((req as any).user.id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        return res.json({
            plan: user.plan || 'NONE',
            expiresAt: user.licenseExpiresAt,
            isValid: user.plan ? true : false // Simplified check
        });
    } catch (error) {
        res.status(500).json({ message: 'Error checking status' });
    }
};
