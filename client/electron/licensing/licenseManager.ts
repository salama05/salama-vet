import machineId from 'node-machine-id';
const { machineIdSync } = machineId;
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { app } from 'electron';

const SECRET_KEY = process.env.LICENSE_SECRET || 'YOUR_SECURE_STATIC_SECRET_KEY_HERE_CHANGE_THIS';
const LICENSE_FILE_NAME = 'license.enc';

// Hardware ID (Unique per machine)
const getHardwareId = () => {
    try {
        return machineIdSync();
    } catch (e) {
        console.error('Failed to get Machine ID', e);
        return 'fallback-hwid-unknown';
    }
};

// Encryption settings
const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = crypto.scryptSync(getHardwareId(), 'salt', 32); // Derived from HWID!
const IV_LENGTH = 16;

export interface LicenseData {
    key: string; // The Activation Code (JWT)
    hwid: string;
    activatedAt: string;
}

export const loadLicense = (): LicenseData | null => {
    const userDataPath = app.getPath('userData');
    const licensePath = path.join(userDataPath, LICENSE_FILE_NAME);

    if (!fs.existsSync(licensePath)) return null;

    try {
        const fileContent = fs.readFileSync(licensePath, 'utf8');
        // Decrypt
        const [ivHex, encryptedHex] = fileContent.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const encrypted = Buffer.from(encryptedHex, 'hex');
        const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
        let decrypted = decipher.update(encrypted);
        decrypted = Buffer.concat([decrypted, decipher.final()]);

        return JSON.parse(decrypted.toString());
    } catch (error) {
        console.error('Failed to load/decrypt license:', error);
        return null; // Tampered or moved to another machine
    }
};

export const saveLicense = (activationCode: string): boolean => {
    const userDataPath = app.getPath('userData');
    const licensePath = path.join(userDataPath, LICENSE_FILE_NAME);

    const data: LicenseData = {
        key: activationCode,
        hwid: getHardwareId(),
        activatedAt: new Date().toISOString()
    };

    try {
        const jsonStr = JSON.stringify(data);
        // Encrypt
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
        let encrypted = cipher.update(jsonStr);
        encrypted = Buffer.concat([encrypted, cipher.final()]);

        const fileContent = `${iv.toString('hex')}:${encrypted.toString('hex')}`;
        fs.writeFileSync(licensePath, fileContent);
        return true;
    } catch (error) {
        console.error('Failed to save license:', error);
        return false;
    }
};

export const verifyLicense = (activationCode?: string): { valid: boolean; message?: string; plan?: string; expiresAt?: string } => {
    // 1. If code provided (Activation attempt), verify JWT signature
    // 2. If no code (Startup check), load from disk first

    let token = activationCode;

    if (!token) {
        const saved = loadLicense();
        if (!saved) return { valid: false, message: 'No license found' };

        // Strict HWID Check
        if (saved.hwid !== getHardwareId()) {
            return { valid: false, message: 'License copied from another machine' };
        }
        token = saved.key;
    }

    try {
        // Verify JWT
        const decoded = jwt.verify(token, SECRET_KEY) as any;

        // Check Expiry
        if (decoded.expiresAt) {
            const expiryDate = new Date(decoded.expiresAt);
            if (new Date() > expiryDate) {
                return { valid: false, message: 'License Expired' };
            }
        }

        return {
            valid: true,
            plan: decoded.plan,
            expiresAt: decoded.expiresAt
        };

    } catch (error) {
        return { valid: false, message: 'Invalid Activation Code' };
    }
};
