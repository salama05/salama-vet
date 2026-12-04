import express from 'express';
console.log('--- SERVER STARTING UP ---');
import mongoose from 'mongoose';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import User from './models/User';
import Customer from './models/Customer';
import Supplier from './models/Supplier';
import Sale from './models/Sale';
import Treatment from './models/Treatment';
import Purchase from './models/Purchase';
import OpeningStock from './models/OpeningStock';
import ConsumedProduct from './models/ConsumedProduct';
import dotenv from 'dotenv';
import helmet from 'helmet';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: (origin, callback) => {
        const allowedOrigins = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : [];
        if (!origin || allowedOrigins.includes(origin) || origin.includes('localhost:') || origin.includes('127.0.0.1:')) {
            callback(null, true);
        } else {
            console.log(`[CORS] Rejected origin: ${origin}`);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));
app.use(helmet());
app.use(morgan('dev'));

app.use((req, res, next) => {
    console.log(`[DEBUG] Incoming Request: ${req.method} ${req.originalUrl}`);
    next();
});

// Database Connection
// Database Connection
import connectDB from './config/db';

connectDB().then(async (conn) => {
    if (!conn) return;

    // One-time Index Drop: Clear stale unique constraints that prevent multi-tenancy
    try {
        const db = conn.connection.db;
        if (db) {
            // Ignore errors if index doesn't exist
            await db.collection('suppliers').dropIndex('name_1').catch(() => { });
            await db.collection('customers').dropIndex('name_1').catch(() => { });
            console.log('✅ Stale unique indexes cleaned up');
        }
    } catch (err) {
        console.warn('⚠️ Could not clean up indexes (they may not exist)');
    }

    // One-time Data Repair: Re-sync all accumulated totals from records
    const repairDataConsistency = async () => {
        try {
            console.log('🔄 Starting full data consistency check...');

            // 1. Repair Customers
            const customers = await Customer.find({});
            for (const customer of customers) {
                const sales = await Sale.find({ customer: customer._id });
                const treatments = await Treatment.find({ customer: customer._id });

                customer.totalSales = sales.reduce((sum, s) => sum + (s.total || 0), 0);
                customer.totalTreatments = treatments.reduce((sum, t) => sum + (t.total || 0), 0);
                customer.totalPaid = (customer.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
                customer.totalRest = (customer.totalSales + customer.totalTreatments) - customer.totalPaid;

                // Legacy Data Fix: Ensure clinicId exists to pass validation
                if (!customer.clinicId) {
                    customer.clinicId = 'default-clinic-id';
                }

                await customer.save();
            }

            // 2. Repair Suppliers
            const suppliers = await Supplier.find({});
            for (const supplier of suppliers) {
                const purchases = await Purchase.find({ supplier: supplier._id });

                supplier.totalPurchases = purchases.reduce((sum, p) => sum + (p.total || 0), 0);
                supplier.totalPaid = (supplier.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
                supplier.totalRest = supplier.totalPurchases - supplier.totalPaid;

                // Legacy Data Fix: Ensure clinicId exists to pass validation
                if (!supplier.clinicId) {
                    supplier.clinicId = 'default-clinic-id';
                }

                await supplier.save();
            }

            // 3. Repair Legacy Records (Sales, Purchases, Treatments, OpeningStock, ConsumedProduct)
            const modelsToRepair: any[] = [Sale, Purchase, Treatment, OpeningStock, ConsumedProduct];
            for (const Model of modelsToRepair) {
                await (Model as any).updateMany(
                    { $or: [{ clinicId: { $exists: false } }, { clinicId: null }, { clinicId: '' }] },
                    { $set: { clinicId: 'default-clinic-id' } },
                    { strict: false }
                );
            }

            console.log('✅ Data consistency repair completed');
        } catch (err) {
            console.error('❌ Data repair error:', err);
        }
    };

    if (process.env.RUN_REPAIR === 'true') {
        await repairDataConsistency();
    }

    const seedDemoUser = async () => {
        try {
            // Seed Demo User
            const demoUsername = process.env.DEMO_USERNAME || 'demo';
            const demoPassword = process.env.DEMO_PASSWORD || 'demo123';
            const demoClinicId = 'demo-clinic-id';
            const demoPasswordHash = await argon2.hash(demoPassword);

            // Delete and recreate demo user to avoid corruption
            await User.deleteMany({ username: demoUsername });
            await User.create({
                username: demoUsername,
                passwordHash: demoPasswordHash,
                role: 'demo',
                clinicId: demoClinicId,
                plan: 'LIFETIME',
                isVerified: true
            });
            console.log(`✅ Demo user created: ${demoUsername}`);

            // Seed Admin User
            const adminUsername = process.env.ADMIN_USERNAME || 'admin';
            const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
            const adminClinicId = process.env.ADMIN_CLINIC_ID || 'default-clinic-id';
            const adminPasswordHash = await argon2.hash(adminPassword);

            // Delete and recreate admin user to avoid corruption
            await User.deleteMany({ username: adminUsername });
            await User.create({
                username: adminUsername,
                passwordHash: adminPasswordHash,
                role: 'admin',
                clinicId: adminClinicId,
                isVerified: true,
                plan: 'LIFETIME'
            });
            console.log(`✅ Admin user created: ${adminUsername}`);
        } catch (err) {
            console.error('❌ Seeding error:', err);
        }
    };

    await seedDemoUser();
    console.log('Database ready');
});

// Favicon handler to stop 404 errors in logs
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Health Check
app.get('/api/ping', (req, res) => {
    res.json({ message: 'API is alive', time: new Date() });
});

// Routes
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import supplierRoutes from './routes/supplierRoutes';
import customerRoutes from './routes/customerRoutes';
import purchaseRoutes from './routes/purchaseRoutes';
import saleRoutes from './routes/saleRoutes';
import treatmentRoutes from './routes/treatmentRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import openingStockRoutes from './routes/openingStockRoutes';
import consumedProductRoutes from './routes/consumedProductRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import analysisRoutes from './routes/analysisRoutes';
import { restrictDemo } from './middleware/demoRestriction';

// Apply Demo Restriction Middleware Globally
app.use(restrictDemo as any);

import { protect } from './middleware/authMiddleware';
import { checkLicense } from './middleware/licenseMiddleware';
import databaseRoutes from './routes/databaseRoutes';
import licenseRoutes from './routes/licenseRoutes';

// Route Groups
app.use('/api/auth', authRoutes);
app.use('/api/license', licenseRoutes); // License management (admin)

// Core Features - Require Auth AND valid License
app.use('/api/products', protect, checkLicense, productRoutes);
app.use('/api/suppliers', protect, checkLicense, supplierRoutes);
app.use('/api/customers', protect, checkLicense, customerRoutes);
app.use('/api/purchases', protect, checkLicense, purchaseRoutes);
app.use('/api/sales', protect, checkLicense, saleRoutes);
app.use('/api/treatments', protect, checkLicense, treatmentRoutes);
app.use('/api/dashboard', (req, res, next) => {
    console.log('[DEBUG] Routing to dashboardRoutes');
    next();
}, protect, checkLicense, dashboardRoutes);
app.use('/api/opening-stocks', protect, checkLicense, openingStockRoutes);
app.use('/api/consumed-products', protect, checkLicense, consumedProductRoutes);
app.use('/api/appointments', protect, checkLicense, appointmentRoutes);
app.use('/api/analysis', protect, checkLicense, analysisRoutes);
app.use('/api/database', protect, checkLicense, databaseRoutes);

// Catch-all for API routes that didn't match
app.use('/api', (req, res) => {
    console.warn(`[DEBUG-API-404] No route matched for: ${req.method} ${req.originalUrl}`);
    res.status(404).json({
        message: `API Route not found: ${req.method} ${req.originalUrl}`,
        debug: 'CatchAll404'
    });
});

// Serve static files from React build
// On Render, the process.cwd() is usually /opt/render/project/src/server
const clientBuildPath = path.join(process.cwd(), '../client/dist');
app.use(express.static(clientBuildPath));

// Final SPA Fallback
app.use((req, res, next) => {
    if (req.url.startsWith('/api')) return next();
    res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
        if (err) {
            console.error('FRONTEND ERROR at path:', clientBuildPath);
            res.status(500).send(`Frontend build folder not found at: ${clientBuildPath}`);
        }
    });
});

// Start Server
const server = app.listen(PORT, () => {
    console.log('*****************************************');
    console.log(`🚀 SALAMA VET - VERSION 7 (FINAL) ACTIVE`);
    console.log(`📍 Port: ${PORT}`);
    console.log('*****************************************');

    // Signal Handling for Graceful Shutdown
    const gracefulShutdown = async (signal: string) => {
        console.log(`Received ${signal}. Shutting down gracefully...`);

        server.close(() => {
            console.log('HTTPS server closed.');
        });

        try {
            await mongoose.connection.close(false);
            console.log('MongoDB connection closed.');
            process.exit(0);
        } catch (err) {
            console.error('Error during shutdown:', err);
            process.exit(1);
        }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
});
