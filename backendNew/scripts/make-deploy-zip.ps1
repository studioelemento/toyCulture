# Creates Hostinger-ready ZIP of backendNew (no secrets, no node_modules).
# Run from repo root:  powershell -File backendNew/scripts/make-deploy-zip.ps1

$ErrorActionPreference = "Stop"
$backendRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$backendNew = Join-Path $backendRoot "backendNew"
if (-not (Test-Path (Join-Path $backendNew "app.js"))) {
    $backendNew = Split-Path $PSScriptRoot -Parent
}

$staging = Join-Path $env:TEMP "toyculture-api-deploy"
$zipPath = Join-Path ([Environment]::GetFolderPath("Desktop")) "toyculture-api.zip"

Remove-Item $staging -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $staging | Out-Null

$excludeDirs = @("node_modules", ".git")
$excludeFiles = @(".env")

robocopy $backendNew $staging /E /XD $excludeDirs /XF $excludeFiles /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed with exit code $LASTEXITCODE" }

# Empty uploads folder (server will write here); skip local dev junk
$uploads = Join-Path $staging "uploads"
Remove-Item $uploads -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Path $uploads | Out-Null
New-Item -ItemType File -Path (Join-Path $uploads ".gitkeep") -Force | Out-Null

Remove-Item $zipPath -Force -ErrorAction SilentlyContinue
Compress-Archive -Path "$staging\*" -DestinationPath $zipPath -CompressionLevel Optimal

Write-Host ""
Write-Host "Created: $zipPath"
Write-Host "Upload this ZIP in hPanel -> Upload your files -> Node app."
Write-Host "Do NOT upload .env; set variables in Hostinger Environment panel."