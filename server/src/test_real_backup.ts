import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { backupDatabase } from './utils/backupRestore';

dotenv.config({ path: path.join(__dirname, '../.env') });

const runTest = async () => {
    try {
        const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet';
        console.log(`Connecting to ${mongoURI}...`);
        await mongoose.connect(mongoURI);
        console.log('✅ Connected. Starting backup...');

        const result = await backupDatabase();
        console.log('✅ Backup result:', result);

        process.exit(0);
    } catch (err) {
        console.error('❌ Backup test failed:', err);
        process.exit(1);
    }
};

runTest();
