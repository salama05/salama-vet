import mongoose from 'mongoose';
import dotenv from 'dotenv';
import argon2 from 'argon2';
import User from './models/User';

dotenv.config();

const setupDemo = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet');
        console.log('MongoDB Connected');

        const demoUsername = process.env.DEMO_USERNAME || 'demo';
        const demoPassword = process.env.DEMO_PASSWORD || 'demo123';
        const demoClinicId = 'demo-clinic-id';

        const userExists = await User.findOne({ username: demoUsername });
        const passwordHash = await argon2.hash(demoPassword);

        // Delete existing demo user to avoid conflicts
        if (userExists) {
            await User.deleteOne({ username: demoUsername });
            console.log(`🗑️ Deleted existing demo user: ${demoUsername}`);
        }

        // Create fresh demo user
        await User.create({
            username: demoUsername,
            passwordHash,
            role: 'demo',
            clinicId: demoClinicId,
            plan: 'LIFETIME',
            isVerified: true
        });

        console.log(`✅ Demo user created: ${demoUsername}`);
        console.log(`   Clinic ID: ${demoClinicId}`);

        await mongoose.disconnect();
        process.exit(0);
    } catch (error) {
        console.error('❌ Setup Error:', error);
        process.exit(1);
    }
};

setupDemo();
