import mongoose from 'mongoose';
import ActivationCode from './models/ActivationCode';
import User from './models/User';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const testActivation = async () => {
    try {
        console.log('Connecting to database...');
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet');

        // 1. Create a test activation code
        console.log('Creating test activation code...');
        const testCode = 'TEST-CODE-' + Math.random().toString(36).substring(7).toUpperCase();
        await ActivationCode.create({
            code: testCode,
            plan: 'YEARLY'
        });

        // 2. Ensure an admin user exists
        let user = await User.findOne({ role: 'admin' });
        if (!user) {
            console.log('Creating test admin user...');
            user = await User.create({
                username: 'testadmin',
                email: 'test@example.com',
                passwordHash: 'dummy',
                role: 'admin',
                clinicId: 'test-clinic'
            });
        }

        console.log(`Using user: ${user.username}`);

        // 3. Call the activate API
        console.log(`Calling activation API with code: ${testCode}`);
        const response = await axios.post('http://localhost:5000/api/license/activate', {
            licenseKey: testCode
        });

        console.log('Response status:', response.status);
        console.log('Response data:', JSON.stringify(response.data, null, 2));

        if (response.data.success && response.data.licenseToken) {
            console.log('✅ Success! License activated and JWT returned.');

            // 4. Verify DB state
            const updatedCode = await ActivationCode.findOne({ code: testCode });
            if (updatedCode?.used && updatedCode.usedBy?.toString() === user._id.toString()) {
                console.log('✅ DB Verification: ActivationCode marked as used by user.');
            } else {
                console.error('❌ DB Verification Failed: ActivationCode state incorrect.');
            }

            const updatedUser = await User.findById(user._id);
            if (updatedUser?.plan === 'YEARLY' && updatedUser.licenseExpiresAt) {
                console.log('✅ DB Verification: User plan and expiry updated.');
            } else {
                console.error('❌ DB Verification Failed: User state incorrect.');
            }
        } else {
            console.error('❌ Failed: Unexpected API response.');
        }

        await mongoose.disconnect();
    } catch (error: any) {
        console.error('Test Error:', error.response?.data || error.message);
        process.exit(1);
    }
};

testActivation();
