import mongoose from 'mongoose';
import ActivationCode from './models/ActivationCode';
import dotenv from 'dotenv';
import fs from 'fs';
import crypto from 'crypto';

dotenv.config();

const parsePositiveInt = (value: string | undefined): number => {
    if (!value) return 0;
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};

const generateCodes = async (yearlyCount: number, lifetimeCount: number) => {
    const createCode = async (plan: 'YEARLY' | 'LIFETIME') => {
        const rawCode = crypto.randomBytes(6).toString('hex').toUpperCase();
        const formattedCode = rawCode.match(/.{1,4}/g)?.join('-') || rawCode;
        await ActivationCode.create({
            code: formattedCode,
            plan,
        });
    };

    for (let i = 0; i < yearlyCount; i++) {
        await createCode('YEARLY');
    }

    for (let i = 0; i < lifetimeCount; i++) {
        await createCode('LIFETIME');
    }
};

const manageCodes = async () => {
    try {
        const args = process.argv.slice(2);
        const yearlyIndex = args.indexOf('--yearly');
        const lifetimeIndex = args.indexOf('--lifetime');
        const yearlyToCreate = yearlyIndex >= 0 ? parsePositiveInt(args[yearlyIndex + 1]) : 0;
        const lifetimeToCreate = lifetimeIndex >= 0 ? parsePositiveInt(args[lifetimeIndex + 1]) : 0;

        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet');
        let codes = await ActivationCode.find();

        let output = '';

        if (yearlyToCreate > 0 || lifetimeToCreate > 0) {
            await generateCodes(yearlyToCreate, lifetimeToCreate);
            output += `Generated ${yearlyToCreate} YEARLY code(s) and ${lifetimeToCreate} LIFETIME code(s).\n`;
            codes = await ActivationCode.find();
        }

        if (codes.length === 0) {
            output += 'No activation codes found. Generating some for testing...\n';
            await generateCodes(3, 3);
            codes = await ActivationCode.find();
        }

        output += 'Available Activation Codes:\n';
        codes.forEach(c => {
            output += `- Code: ${c.code}, Plan: ${c.plan}, Used: ${c.used}\n`;
        });

        console.log(output);
        fs.writeFileSync('codes_output.txt', output);
        process.exit();
    } catch (error) {
        const errorMsg = 'Error managing codes: ' + (error as Error).message;
        console.error(errorMsg);
        fs.writeFileSync('codes_output.txt', errorMsg);
        process.exit(1);
    }
};

manageCodes();
