import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const testBackup = async () => {
    try {
        const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet';
        console.log(`Connecting to ${mongoURI}...`);
        await mongoose.connect(mongoURI);
        console.log('✅ Connected');

        const db = mongoose.connection.db;
        if (!db) throw new Error('DB is null');

        console.log('Fetching collections...');
        const collections = await db.listCollections().toArray();
        console.log(`Collections found: ${collections.map(c => c.name).join(', ')}`);

        process.exit(0);
    } catch (err) {
        console.error('❌ Test failed:', err);
        process.exit(1);
    }
};

testBackup();
