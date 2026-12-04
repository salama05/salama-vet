import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const connectDB = async () => {
    try {
        const dbType = process.env.DB_TYPE || 'atlas';
        let mongoURI = process.env.MONGO_URI || '';

        if (dbType === 'local') {
            mongoURI = process.env.MONGO_URI_LOCAL || 'mongodb://127.0.0.1:27017/clinic';
            console.log('🖥️  Running in LOCAL MongoDB Mode');
        } else {
            console.log('☁️  Running in ATLAS MongoDB Mode');
        }

        if (!mongoURI) {
            throw new Error("❌ MONGO_URI is not defined in environment variables.");
        }

        const conn = await mongoose.connect(mongoURI);

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

        // Return the connection for further use (e.g. index cleanup)
        return conn;
    } catch (error) {
        console.error(`❌ Error: ${(error as Error).message}`);
        process.exit(1);
    }
};

export default connectDB;
