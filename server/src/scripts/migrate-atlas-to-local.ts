import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const migrate = async () => {
    try {
        const atlasUri = process.env.MONGO_URI;
        const localUri = process.env.MONGO_URI_LOCAL || 'mongodb://127.0.0.1:27017/clinic';

        if (!atlasUri) {
            throw new Error('MONGO_URI (Atlas) is missing in .env');
        }

        console.log('📡 Connecting to Atlas...');
        const atlasConn = await mongoose.createConnection(atlasUri).asPromise();
        console.log('✅ Connected to Atlas');

        console.log('💻 Connecting to Local...');
        const localConn = await mongoose.createConnection(localUri).asPromise();
        console.log('✅ Connected to Local');

        // List of collections to migrate
        if (!atlasConn.db || !localConn.db) {
            throw new Error('Could not access database on one of the connections');
        }

        const collections = await atlasConn.db.listCollections().toArray();

        for (const collectionInfo of collections) {
            const collectionName = collectionInfo.name;
            console.log(`📦 Migrating collection: ${collectionName}...`);

            const data = await atlasConn.db.collection(collectionName).find().toArray();

            if (data.length > 0) {
                // Determine target collection (and clear it if needed to avoid duplicates, or just insert)
                // Here we drop and recreate for a clean migration
                try {
                    await localConn.db.dropCollection(collectionName);
                } catch (e) {
                    // Ignore error if collection doesn't exist
                }

                await localConn.db.collection(collectionName).insertMany(data);
                console.log(`   ✔️  Migrated ${data.length} documents.`);
            } else {
                console.log(`   ⚠️  Collection is empty.`);
            }
        }

        console.log('🎉 Migration Completed Successfully!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Migration Failed:', error);
        process.exit(1);
    }
};

migrate();
