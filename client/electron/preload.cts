import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electron', {
    // Add any IPC methods here
    // License handling
    saveLicense: (token: string) => ipcRenderer.invoke('save-license', token),
    getLicenseStatus: () => ipcRenderer.invoke('get-license-status'),
    onLicenseStatus: (callback: any) => ipcRenderer.on('license-status', (_event, value) => callback(value)),

    // Service status
    getServiceStatus: () => ipcRenderer.invoke('get-service-status'),
    onServiceStatus: (callback: any) => ipcRenderer.on('service-status', (_event, value) => callback(value)),
    onUpdateAvailable: (callback: any) => ipcRenderer.on('update-available', () => callback()),
    onUpdateDownloaded: (callback: any) => ipcRenderer.on('update-downloaded', () => callback()),
});
