import jwt from 'jsonwebtoken';

const SECRET_KEY = process.env.LICENSE_SECRET || 'YOUR_SECURE_STATIC_SECRET_KEY_HERE_CHANGE_THIS';

interface LicensePayload {
    plan: 'LIFETIME' | 'YEARLY';
    email?: string;
    expiresAt?: string | null;
}

const generateLicense = (plan: 'LIFETIME' | 'YEARLY', email: string, durationDays: number = 365) => {
    const payload: LicensePayload = {
        plan,
        email,
        expiresAt: plan === 'YEARLY' 
            ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString() 
            : null
    };

    const token = jwt.sign(payload, SECRET_KEY);
    console.log(`\n=== GENERATED LICENSE ===`);
    console.log(`Plan: ${plan}`);
    console.log(`Email: ${email}`);
    console.log(`Expires: ${payload.expiresAt || 'NEVER'}`);
    console.log(`\nKEY:\n${token}\n`);
    console.log(`=========================\n`);
};

// Check for command line args
const args = process.argv.slice(2);
const type = args[0]?.toUpperCase();
const email = args[1];

if (type === 'LIFETIME' || type === 'YEARLY') {
    generateLicense(type as any, email || 'unknown@user.com');
} else {
    console.log('Usage: npx ts-node scripts/generate-license.ts <LIFETIME|YEARLY> <email>');
}
