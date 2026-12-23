$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $root "dist"
$appDir = Join-Path $dist "app"
$cache = Join-Path $root "packaging\cache"
$pythonVersion = "3.13.17"
$pythonZipName = "python-$pythonVersion-embed-amd64.zip"
$pythonUrl = "https://www.python.org/ftp/python/$pythonVersion/$pythonZipName"
$pythonZip = Join-Path $cache $pythonZipName
$iscc = @(
  "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
  "$env:ProgramFiles\Inno Setup 6\ISCC.exe",
  "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $iscc) {
  throw "Inno Setup 6 not found. Install it and run build.ps1 again."
}

New-Item -ItemType Directory -Path $cache -Force | Out-Null
if (-not (Test-Path $pythonZip)) {
  Invoke-WebRequest -Uri $pythonUrl -OutFile $pythonZip
}

if (Test-Path $appDir) {
  Remove-Item $appDir -Recurse -Force
}
New-Item -ItemType Directory -Path $appDir -Force | Out-Null

$copy = @(
  "index.html",
  "server.py",
  "start.ps1",
  "happy.ico",
  "happy.png",
  "data.example.json",
  "css",
  "js"
)
foreach ($name in $copy) {
  Copy-Item -Path (Join-Path $root $name) -Destination (Join-Path $appDir $name) -Recurse -Force
}

$pythonDir = Join-Path $appDir "python"
New-Item -ItemType Directory -Path $pythonDir -Force | Out-Null
Expand-Archive -Path $pythonZip -DestinationPath $pythonDir -Force

& $iscc (Join-Path $root "installer\happy-adhd.iss")
Write-Host "Built $(Join-Path $dist 'HappyADHD-Setup.exe')"
