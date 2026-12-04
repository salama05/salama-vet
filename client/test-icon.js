import { app, BrowserWindow } from 'electron';
import path from 'path';

app.on('ready', () => {
    try {
        const win = new BrowserWindow({
            icon: path.join(__dirname, 'nonexistent.svg')
        });
        console.log("BrowserWindow created!");
        process.exit(0);
    } catch (e) {
        console.error("BrowserWindow threw an error:", e);
        process.exit(1);
    }
});
