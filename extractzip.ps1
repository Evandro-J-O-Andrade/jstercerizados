$zipPath = $args[0]
$destDir = $args[1]
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory($zipPath, $destDir)
Write-Host "Extracted to $destDir"
