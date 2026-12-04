import jwt from 'jsonwebtoken';

export interface LicensePayload {
    userId: string;
    email: string;
    plan: 'YEARLY' | 'LIFETIME';
    expiresAt?: Date | string;
}

export const generateLicenseToken = (payload: LicensePayload) => {
    return jwt.sign(payload, process.env.LICENSE_SECRET || 'license_secret_key_123');
};

export const verifyLicenseToken = (token: string): LicensePayload | null => {
    try {
        return jwt.verify(token, process.env.LICENSE_SECRET || 'license_secret_key_123') as LicensePayload;
    } catch (err) {
        return null;
    }
};
