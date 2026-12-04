import { Request, Response } from 'express';
import { backupDatabase, restoreDatabase, listBackups } from '../utils/backupRestore';

export const createBackup = async (req: Request, res: Response) => {
    try {
        const result = await backupDatabase();
        res.status(200).json({ message: 'Backup created successfully', data: result });
    } catch (error) {
        res.status(500).json({ message: 'Backup creation failed', error: (error as Error).message });
    }
};

export const restoreBackup = async (req: Request, res: Response) => {
    try {
        const { folderName } = req.body;
        if (!folderName) {
            return res.status(400).json({ message: 'Folder name is required' });
        }

        await restoreDatabase(folderName);
        res.status(200).json({ message: 'Database restored successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Restore failed', error: (error as Error).message });
    }
};

export const getBackups = async (req: Request, res: Response) => {
    try {
        const backups = await listBackups();
        res.status(200).json(backups);
    } catch (error) {
        res.status(500).json({ message: 'Failed to list backups', error: (error as Error).message });
    }
};
