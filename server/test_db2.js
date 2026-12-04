const mongoose = require('mongoose');
require('dotenv').config();

async function run() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/vet-dashboard');
    const db = mongoose.connection.db;

    const sales = await db.collection('sales').find({}).limit(2).toArray();
    console.log('Sample Sales:', JSON.stringify(sales, null, 2));

    const purchases = await db.collection('purchases').find({}).limit(2).toArray();
    console.log('Sample Purchases:', JSON.stringify(purchases, null, 2));

    const analysis = await db.collection('sales').aggregate([
        {
            $group: {
                _id: "$product",
                totalRevenue: { $sum: "$total" },
            }
        },
        { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'productInfo' } }
    ]).limit(2).toArray();

    console.log('Lookup Test:', JSON.stringify(analysis, null, 2));
    process.exit(0);
}

run().catch(console.error);
