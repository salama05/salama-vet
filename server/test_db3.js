const mongoose = require('mongoose');
require('dotenv').config();
const fs = require('fs');

async function run() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/vet-dashboard');
    const db = mongoose.connection.db;

    const sales = await db.collection('sales').find({}).limit(2).toArray();
    const purchases = await db.collection('purchases').find({}).limit(2).toArray();

    const analysis = await db.collection('sales').aggregate([
        {
            $group: {
                _id: "$product",
                totalRevenue: { $sum: "$total" },
            }
        },
        { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'productInfo' } }
    ]).limit(2).toArray();

    const out = { sales, purchases, analysis };
    fs.writeFileSync('output.json', JSON.stringify(out, null, 2), 'utf8');
    process.exit(0);
}

run().catch(console.error);
