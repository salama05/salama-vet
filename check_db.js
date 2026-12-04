const mongoose = require('mongoose');
require('dotenv').config({ path: 'server/.env' });

async function check() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/vet-dashboard');
    const db = mongoose.connection.db;

    const sales = await db.collection('sales').find({}).limit({ limit: 5 }).toArray();
    console.log('Sample Sales:', JSON.stringify(sales, null, 2));

    const analysis = await db.collection('sales').aggregate([
        {
            $group: {
                _id: "$product",
                totalRevenue: { $sum: "$total" },
            }
        },
        { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'productInfo' } }
    ]).toArray();
    console.log('Lookup Test:', JSON.stringify(analysis, null, 2));

    process.exit(0);
}

check().catch(console.error);
