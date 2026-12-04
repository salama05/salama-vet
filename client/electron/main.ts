import { app, BrowserWindow, shell, ipcMain, Tray, Menu, session } from 'electron';
import pkg from 'electron-updater';
const { autoUpdater } = pkg;
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { fork, spawn, ChildProcess } from 'child_process';
import { verifyLicense, saveLicense } from './licensing/licenseManager.js';

// Suppress security warnings in dev
if (process.env.VITE_DEV_SERVER_URL) {
    process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;
let serverProcess: ChildProcess | null = null;
let mongodProcess: ChildProcess | null = null;
let tray: Tray | null = null;
let isQuitting = false;

// --- Process Management ---

const getAppPath = () => {
    return app.isPackaged ? path.dirname(app.getPath('exe')) : path.join(__dirname, '../..');
};

const startServer = () => {
    if (!app.isPackaged) {
        console.log('Development Mode: Skipping Server Spawn (Run "npm run dev:server" separately)');
        return;
    }

    const appPath = getAppPath();
    const serverPath = path.join(appPath, 'resources', 'server', 'dist', 'server.js');
    console.log(`[Electron] Starting Server from: ${serverPath}`);

    if (fs.existsSync(serverPath)) {
        const env = {
            ...process.env,
            PORT: '5000',
            DB_TYPE: 'local',
            MONGO_URI: 'mongodb://127.0.0.1:27017/vet_dashboard', // Local DB
            MONGO_URI_LOCAL: 'mongodb://127.0.0.1:27017/vet_dashboard',
            NODE_ENV: 'production',
            USER_DATA_PATH: app.getPath('userData'),
            BACKUP_PATH: path.join(app.getPath('userData'), 'backups')
        };

        sendServiceStatus('server', 'starting');
        serverProcess = fork(serverPath, [], {
            env,
            stdio: 'pipe'
        });

        const logPath = path.join(app.getPath('desktop'), 'salama-debug.log');
        fs.appendFileSync(logPath, `[Electron] Server started at ${new Date().toISOString()}\n`);

        serverProcess.stdout?.on('data', (data) => {
            const log = data.toString();
            console.log(`[SERVER]: ${log}`);
            fs.appendFileSync(logPath, `[SERVER]: ${log}\n`);
            if (log.includes('Server running on port')) {
                sendServiceStatus('server', 'ready');
            }
        });
        serverProcess.stderr?.on('data', (data) => {
            console.error(`[SERVER ERR]: ${data}`);
            fs.appendFileSync(logPath, `[SERVER ERR]: ${data}\n`);
        });
        serverProcess.on('error', (err) => {
            console.error('[Electron] Failed to start server:', err);
            fs.appendFileSync(logPath, `[Electron ERR]: ${err.message}\n`);
        });
        serverProcess.on('exit', (code) => {
            console.log(`[Electron] Server exited with code ${code}`);
            fs.appendFileSync(logPath, `[Electron] Server exited with code ${code}\n`);
            sendServiceStatus('server', 'stopped', `Exited with code ${code}`);
            serverProcess = null;
        });

    } else {
        console.error('[Electron] Server file not found at:', serverPath);
        mainWindow?.webContents.send('service-status', { service: 'server', status: 'error', message: 'Server file not found' });
    }
};

const sendServiceStatus = (service: string, status: string, message?: string) => {
    mainWindow?.webContents.send('service-status', { service, status, message });
};

const startMongoDB = () => {
    const appPath = getAppPath();

    // Paths for Portable MongoDB
    // In Production: resources/database/bin/mongod.exe
    // In Development: database/bin/mongod.exe (project root)

    const mongoBinDir = app.isPackaged
        ? path.join(appPath, 'resources', 'database', 'bin')
        : path.join(process.cwd(), 'database', 'bin');

    const mongoExe = process.platform === 'win32' ? 'mongod.exe' : 'mongod';
    const finalMongoPath = path.join(mongoBinDir, mongoExe);

    const dbDir = app.isPackaged
        ? path.join(app.getPath('userData'), 'database_data')
        : path.join(process.cwd(), 'database', 'data');

    // Check if mongo binary exists
    if (fs.existsSync(finalMongoPath)) {
        console.log(`[Electron] Found Portable MongoDB at ${finalMongoPath}. Starting...`);

        // Ensure db directory exists
        if (!fs.existsSync(dbDir)) {
            fs.mkdirSync(dbDir, { recursive: true });
        }

        mongodProcess = spawn(finalMongoPath, ['--dbpath', dbDir, '--port', '27017']);

        mongodProcess.stdout?.on('data', (data) => {
            const log = data.toString();
            // Suppress verbose mongo logs
            if (log.includes('Waiting for connections')) {
                console.log('[Electron] ✅ MongoDB is ready');
                sendServiceStatus('mongodb', 'ready');
            }
        });

        mongodProcess.stderr?.on('data', (data) => console.error(`[MongoDB Err]: ${data}`));

        mongodProcess.on('exit', (code) => {
            // 48 (Linux/Mac) or 100 (Windows) = EADDRINUSE
            if (code === 48 || code === 100) {
                console.log(`[Electron] MongoDB seems to be already running (Exit Code: ${code}). Using existing instance.`);
                sendServiceStatus('mongodb', 'ready', 'Already running');
            } else {
                console.log(`[Electron] MongoDB exited with code ${code}`);
                sendServiceStatus('mongodb', 'stopped', `Exited with code ${code}`);
            }
            mongodProcess = null;
        });

    } else {
        console.log(`[Electron] Portable MongoDB not found at ${finalMongoPath}. Assuming External or Atlas.`);
    }
};

const killProcesses = () => {
    if (serverProcess) {
        console.log('[Electron] Killing Server Process...');
        serverProcess.kill();
        serverProcess = null;
    }
    if (mongodProcess) {
        console.log('[Electron] Killing MongoDB Process...');
        // Try gentle kill first
        mongodProcess.kill('SIGTERM');
        // Force kill if needed is hard to guarantee synchronously in will-quit, 
        // but typically SIGTERM is enough for mongod to clean up lockfile.
        mongodProcess = null;
    }
};

// --- Tray Management ---

const setupTray = () => {
    const iconPath = app.isPackaged
        ? path.join(process.resourcesPath, 'app-icon.svg')
        : path.join(__dirname, '../public/app-icon.svg');

    if (!fs.existsSync(iconPath)) {
        console.warn('[Electron] Tray icon not found at:', iconPath);
    }

    try {
        tray = new Tray(iconPath);
        const contextMenu = Menu.buildFromTemplate([
            { label: 'Salama VET', enabled: false },
            { type: 'separator' },
            { label: 'Show App', click: () => mainWindow?.show() },
            {
                label: 'Exit',
                click: () => {
                    isQuitting = true;
                    app.quit();
                }
            }
        ]);

        tray.setToolTip('Salama VET');
        tray.setContextMenu(contextMenu);
        tray.on('double-click', () => mainWindow?.show());
    } catch (e: any) {
        console.warn('[Electron] Failed to create Tray icon (SVG not supported on Win32):', e.message);
    }
};

// --- Update Management ---

const checkUpdates = () => {
    if (!app.isPackaged) return;

    autoUpdater.checkForUpdatesAndNotify();

    autoUpdater.on('update-available', () => {
        mainWindow?.webContents.send('update-available');
    });

    autoUpdater.on('update-downloaded', () => {
        mainWindow?.webContents.send('update-downloaded');
    });
};

// --- Window Management ---

const createWindow = () => {
    const iconPath = process.env.VITE_DEV_SERVER_URL
        ? path.join(__dirname, '../public/app-icon.svg')
        : path.join(__dirname, '../dist/app-icon.svg');

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        show: false,
        icon: iconPath,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    if (process.env.VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
        const result = verifyLicense();
        mainWindow?.webContents.send('license-status', result);
        checkUpdates();
    });

    mainWindow.on('close', (event) => {
        if (!isQuitting) {
            event.preventDefault();
            mainWindow?.hide();
        }
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https:')) {
            shell.openExternal(url);
        }
        return { action: 'deny' };
    });
};

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });

    app.on('ready', () => {
        // CSP Setup
        session.defaultSession.webRequest.onHeadersReceived((details: any, callback: any) => {
            const isHtml = details.responseHeaders?.['content-type']?.[0]?.toLowerCase().includes('text/html');
            // Allow resources from localhost:5000 (API) and ws://localhost:5173 (Dev HMR)
            if (isHtml) {
                const csp = [
                    "default-src 'self'",
                    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
                    "font-src 'self' https://fonts.gstatic.com",
                    "img-src 'self' data: https:",
                    "connect-src 'self' http://localhost:5000 ws://localhost:5173",
                    "frame-src 'none'",
                    "object-src 'none'"
                ].join('; ');

                callback({ responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] } });
            } else {
                callback({ responseHeaders: details.responseHeaders });
            }
        });

        startMongoDB();
        startServer();
        setupTray();
        createWindow();
    });
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        killProcesses();
        app.quit();
    }
});

app.on('will-quit', () => {
    killProcesses();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

// IPC Handlers
ipcMain.handle('save-license', (_event, token) => {
    if (saveLicense(token)) {
        return verifyLicense(token);
    }
    return { valid: false, message: 'Failed to save license' };
});

ipcMain.handle('get-license-status', () => {
    return verifyLicense();
});

ipcMain.handle('get-service-status', () => {
    // This could return the current cached status if needed
    return { server: serverProcess ? 'running' : 'stopped', mongodb: mongodProcess ? 'running' : 'stopped' };
});

