const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const url = "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-6.0.14.zip";
const zipPath = path.join(__dirname, 'mongo.zip');
const extPath = path.join(__dirname, 'mongo_ext');
const destDir = path.join(__dirname, 'database', 'bin');
const dataDir = path.join(__dirname, 'database', 'data');
const finalExe = path.join(destDir, 'mongod.exe');

if (fs.existsSync(finalExe)) {
    console.log("mongod.exe already exists! Exiting.");
    process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

console.log("Downloading MongoDB (Node.js fast mode)...");

const file = fs.createWriteStream(zipPath);
const request = https.get(url, function(response) {
    const totalBytes = parseInt(response.headers['content-length'], 10);
    let downloadedBytes = 0;
    
    response.on('data', chunk => {
        downloadedBytes += chunk.length;
        const progress = ((downloadedBytes / totalBytes) * 100).toFixed(2);
        process.stdout.write(`\rDownloading: ${progress}%`);
    });

    response.pipe(file);
    
    file.on('finish', function() {
        file.close();
        console.log("\nDownload complete. Extracting...");
        try {
            // Using powershell to extract
            execSync(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${extPath}' -Force"`);
            
            console.log("Locating mongod.exe...");
            // Use robocopy or powershell to copy mongod
            execSync(`powershell -Command "Copy-Item (Get-ChildItem -Path '${extPath}' -Filter 'mongod.exe' -Recurse | Select-Object -First 1).FullName -Destination '${finalExe}' -Force"`);
            
            console.log("Cleaning up...");
            fs.unlinkSync(zipPath);
            fs.rmSync(extPath, { recursive: true, force: true });
            
            console.log("✅ Offline MongoDB is successfully set up!");
        } catch (err) {
            console.error("\nError during extraction:", err.message);
        }
    });
}).on('error', function(err) {
    fs.unlink(zipPath, () => {});
    console.error("Error downloading:", err.message);
});