const mongoose = require('mongoose');
require('dotenv').config();

async function migrate() {
    console.log('Starting migration...');
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/vet-dashboard';
    await mongoose.connect(uri);
    const db = mongoose.connection.db;

    const collections = ['sales', 'purchases', 'treatments', 'openingstocks', 'consumedproducts'];

    for (const col of collections) {
        try {
            const collection = db.collection(col);
            const res = await collection.updateMany(
                { $or: [{ clinicId: { $exists: false } }, { clinicId: null }, { clinicId: "" }] },
                { $set: { clinicId: "default-clinic-id" } }
            );
            console.log(`Updated ${col}: matched ${res.matchedCount}, modified ${res.modifiedCount}`);
        } catch (e) {
            console.error(`Error updating ${col}:`, e.message);
        }
    }

    console.log('Migration complete.');
    process.exit(0);
}

migrate().catch(console.error);
