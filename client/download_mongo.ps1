$url = "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-6.0.14.zip"
$zipFile = "D:\1- my projects 2026\salama-VET\client\mongo.zip"
$extPath = "D:\1- my projects 2026\salama-VET\client\mongo_ext"
$destPath = "D:\1- my projects 2026\salama-VET\client\database\bin\mongod.exe"

Write-Host "Started downloading MongoDB. This may take a few minutes..."
Invoke-WebRequest -Uri $url -OutFile $zipFile

Write-Host "Extracting..."
Expand-Archive -Path $zipFile -DestinationPath $extPath -Force

Write-Host "Copying mongod.exe..."
# Search for mongod.exe dynamically in case the folder name inside the zip changes slightly
$mongoExe = Get-ChildItem -Path $extPath -Filter "mongod.exe" -Recurse | Select-Object -First 1
if ($mongoExe) {
    Copy-Item $mongoExe.FullName -Destination $destPath -Force
    Write-Host "mongod.exe successfully copied!"
} else {
    Write-Host "mongod.exe not found in the extracted files!"
}

Write-Host "Cleaning up..."
Remove-Item $zipFile -Force
Remove-Item $extPath -Recurse -Force

Write-Host "Done!"