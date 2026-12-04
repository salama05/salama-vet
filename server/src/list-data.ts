import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product';
import Treatment from './models/Treatment';

dotenv.config();

const listData = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/salama_vet');
        console.log('--- PRODUCTS ---');
        const products = await Product.find({});
        products.forEach(p => console.log(`ID: ${p._id}, Name: ${p.name}`));

        console.log('\n--- TREATMENTS ---');
        const treatments = await Treatment.find({});
        treatments.forEach(t => console.log(`ID: ${t._id}, Notes: ${(t as any).notes}, Animal: ${(t as any).animalName}`));

        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

listData();
