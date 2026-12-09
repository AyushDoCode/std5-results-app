$ErrorActionPreference = 'Stop'
$appRoot = Split-Path -Parent $PSScriptRoot
$runtimeRoot = Join-Path $appRoot '.runtime/mongodb'
$downloadRoot = Join-Path $runtimeRoot 'download'
$binary = Join-Path $runtimeRoot 'bin/mongod.exe'
if (-not (Test-Path -LiteralPath $binary)) {
    New-Item -ItemType Directory -Force -Path $downloadRoot | Out-Null
    $archive = Join-Path $downloadRoot 'mongodb.zip'
    $checksum = Join-Path $downloadRoot 'mongodb.sha256'
    $url = 'https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.40.zip'
    Invoke-WebRequest -Uri $url -OutFile $archive
    Invoke-WebRequest -Uri "$url.sha256" -OutFile $checksum
    $expected = (Get-Content -LiteralPath $checksum -Raw).Trim().Split(' ')[0]
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) { throw 'MongoDB checksum mismatch.' }
    $expanded = Join-Path $downloadRoot 'expanded'
    Expand-Archive -LiteralPath $archive -DestinationPath $expanded -Force
    $serverBinary = Get-ChildItem -LiteralPath $expanded -Recurse -Filter 'mongod.exe' | Select-Object -First 1
    if (-not $serverBinary) { throw 'MongoDB archive does not contain mongod.exe.' }
    $binaryDirectory = Join-Path $runtimeRoot 'bin'
    New-Item -ItemType Directory -Force -Path $binaryDirectory | Out-Null
    Copy-Item -LiteralPath $serverBinary.FullName -Destination $binary
    Get-ChildItem -LiteralPath $serverBinary.DirectoryName -Filter '*.dll' | Copy-Item -Destination $binaryDirectory
}
$envPath = Join-Path $appRoot '.env'
if (-not (Test-Path -LiteralPath $envPath)) { Copy-Item -LiteralPath (Join-Path $appRoot '.env.example') -Destination $envPath }
Write-Output 'Local MongoDB is installed. Run npm run db:check, then npm run dev.'
