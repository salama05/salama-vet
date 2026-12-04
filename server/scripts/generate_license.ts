import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const SECRET_KEY = process.env.LICENSE_SECRET || 'YOUR_SECURE_STATIC_SECRET_KEY_HERE_CHANGE_THIS';

const generateLicense = (plan: 'YEARLY' | 'LIFETIME', validityDays?: number) => {
    const payload: any = {
        plan,
        batchId: Math.random().toString(36).substring(7),
        createdAt: new Date().toISOString(),
    };

    if (plan === 'YEARLY') {
        const expiresIn = validityDays ? `${validityDays}d` : '365d';
        payload.expiresAt = new Date(Date.now() + (validityDays || 365) * 24 * 60 * 60 * 1000).toISOString();
    }

    const token = jwt.sign(payload, SECRET_KEY, { expiresIn: plan === 'YEARLY' ? '365d' : undefined });

    console.log(`\n=== Generated License Key [${plan}] ===`);
    console.log(`Expires: ${payload.expiresAt || 'Never (Lifetime)'}`);
    console.log(`Batch ID: ${payload.batchId}`);
    console.log('---------------------------------------------------');
    console.log(token);
    console.log('---------------------------------------------------\n');

    // Optionally save to a file
    fs.appendFileSync('generated_licenses.txt', `${new Date().toISOString()} - ${plan} - ${token}\n`);
};

// Check command line arguments
const args = process.argv.slice(2);
const planArg = args[0]?.toUpperCase();

if (planArg === 'YEARLY' || planArg === 'LIFETIME') {
    generateLicense(planArg as 'YEARLY' | 'LIFETIME');
} else {
    console.log('Usage: ts-node scripts/generate_license.ts <YEARLY|LIFETIME>');
    console.log('Example: ts-node scripts/generate_license.ts LIFETIME');
}
