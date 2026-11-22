$zipPath = $args[0]
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$zip.Entries | Sort-Object FullName | ForEach-Object {
    "{0}  ({1:N0} bytes)" -f $_.FullName, $_.Length
}
$zip.Dispose()
