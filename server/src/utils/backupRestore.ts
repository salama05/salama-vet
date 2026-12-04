import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';

export const backupDatabase = async () => {
    try {
        console.log('🔄 Starting database backup...');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const backupDir = process.env.BACKUP_PATH || path.join(__dirname, '../../backups');

        if (!fs.existsSync(backupDir)) {
            console.log(`📁 Creating backup directory: ${backupDir}`);
            fs.mkdirSync(backupDir, { recursive: true });
        }

        const folderName = `backup-${timestamp}`;
        const backupPath = path.join(backupDir, folderName);
        fs.mkdirSync(backupPath);
        console.log(`📂 Created backup folder: ${folderName}`);

        const db = mongoose.connection.db;
        if (!db) {
            console.error('❌ Database connection not established (mongoose.connection.db is null)');
            throw new Error('Database connection not established');
        }

        console.log('📦 Fetching collections...');
        const collections = await db.listCollections().toArray();
        console.log(`📑 Found ${collections.length} collections`);

        for (const col of collections) {
            // Skip system collections
            if (col.name.startsWith('system.')) continue;

            console.log(`💾 Exporting collection: ${col.name}`);
            const data = await db.collection(col.name).find().toArray();
            fs.writeFileSync(path.join(backupPath, `${col.name}.json`), JSON.stringify(data, null, 2));
            console.log(`✅ Exported ${data.length} documents from ${col.name}`);
        }

        console.log(`✨ Backup completed successfully at: ${backupPath}`);
        return { success: true, path: backupPath, fileName: folderName };
    } catch (error) {
        console.error('❌ Backup process failed:', error);
        throw new Error(`Backup failed: ${(error as Error).message}`);
    }
};

export const restoreDatabase = async (backupFolder: string) => {
    try {
        const backupDir = process.env.BACKUP_PATH || path.join(__dirname, '../../backups');
        const fullPath = path.join(backupDir, backupFolder);

        if (!fs.existsSync(fullPath)) {
            throw new Error('Backup folder not found');
        }

        const db = mongoose.connection.db;
        if (!db) throw new Error('Database connection not established');

        const files = fs.readdirSync(fullPath);

        for (const file of files) {
            if (file.endsWith('.json')) {
                const collectionName = file.replace('.json', '');
                const content = fs.readFileSync(path.join(fullPath, file), 'utf-8');
                const data = JSON.parse(content);

                // Use a clean restore: delete current data
                await db.collection(collectionName).deleteMany({});

                if (data && data.length > 0) {
                    await db.collection(collectionName).insertMany(data);
                }
            }
        }

        console.log(`✅ Restore successful from: ${fullPath}`);
        return { success: true };
    } catch (error) {
        console.error('❌ Restore failed:', error);
        throw new Error(`Restore failed: ${(error as Error).message}`);
    }
};

export const listBackups = async () => {
    const backupDir = process.env.BACKUP_PATH || path.join(__dirname, '../../backups');
    if (!fs.existsSync(backupDir)) return [];

    const files = fs.readdirSync(backupDir).map(file => {
        const stats = fs.statSync(path.join(backupDir, file));
        return {
            name: file,
            createdAt: stats.birthtime,
            type: stats.isDirectory() ? 'folder' : 'file'
        };
    });

    return files.filter(f => f.type === 'folder').sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
};
