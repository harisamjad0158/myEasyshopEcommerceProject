<#
.SYNOPSIS
  Starts the EasyShop electronics candidate locally on http://127.0.0.1:3100.

.DESCRIPTION
  Runs the candidate image as a hardened container (read-only root FS, all
  capabilities dropped, no-new-privileges, CPU/memory limits) on the local
  docker-compose network, using the same MongoDB as the compose app.

  Secrets are never stored in this script, on the command line or in logs:
  JWT_SECRET and MONGODB_URI are read at runtime from the running compose app
  container (or taken from the current session if already set) and passed to
  docker by name only (-e NAME). Google OAuth credentials are optional; pass
  -PromptGoogle to enter them, or set $env:GOOGLE_CLIENT_ID and
  $env:GOOGLE_CLIENT_SECRET beforehand. PayPal is optional the same way:
  -PromptPayPal, or $env:PAYPAL_CLIENT_ID / $env:PAYPAL_CLIENT_SECRET (and
  optionally $env:PAYPAL_ENVIRONMENT, default sandbox). Without them the
  checkout offers cash on delivery only.

  Nothing here touches Azure, AKS, ACR, Terraform or database volumes.

.EXAMPLE
  .\scripts\local\Start-EasyShop.ps1 -ReplaceCandidate -OpenBrowser
#>
[CmdletBinding()]
param(
  [string]$Image = 'easyshop-azure:1.0.5-phasec-rc10',
  [string]$ContainerName = 'easyshop-electronics',
  [int]$Port = 3100,
  [string]$Network = 'easyshop-azure_easyshop-network',
  [string]$SourceContainer = 'easyshop-azure-app-1',
  [string]$GoogleRedirectUri = 'http://127.0.0.1:3100/api/auth/google/callback',
  # Stop (not delete) the earlier redesign candidate if it holds the port.
  [switch]$ReplaceCandidate,
  [switch]$PromptGoogle,
  [switch]$PromptPayPal,
  [switch]$OpenBrowser
)

$ErrorActionPreference = 'Stop'

function Write-Ok([string]$Message) { Write-Host "[ OK ] $Message" -ForegroundColor Green }
function Write-Fail([string]$Message) { Write-Host "[FAIL] $Message" -ForegroundColor Red }
function Write-Step([string]$Message) { Write-Host "[....] $Message" -ForegroundColor Cyan }

function Get-ContainerEnvValue([string]$Container, [string]$Name) {
  $lines = docker inspect $Container --format '{{range .Config.Env}}{{println .}}{{end}}'
  if ($LASTEXITCODE -ne 0) { return $null }
  foreach ($line in $lines) {
    if ($line.StartsWith("$Name=")) { return $line.Substring($Name.Length + 1) }
  }
  return $null
}

try {
  docker version --format '{{.Server.Version}}' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Docker is not running.' }

  docker image inspect $Image *> $null
  if ($LASTEXITCODE -ne 0) { throw "Image $Image not found locally (it is never pulled from a registry)." }
  Write-Ok "Image $Image present"

  # Port ownership
  $holder = docker ps --filter "publish=$Port" --format '{{.Names}}'
  if ($holder) {
    if ($holder -eq $ContainerName) {
      Write-Ok "$ContainerName already running on port $Port"
      if ($OpenBrowser) { Start-Process "http://127.0.0.1:$Port/" }
      exit 0
    }
    if ($ReplaceCandidate -and $holder -eq 'easyshop-redesign-candidate') {
      Write-Step "Stopping (keeping) $holder to free port $Port"
      docker stop $holder | Out-Null
    } else {
      throw "Port $Port is used by container '$holder'. Stop it first (or use -ReplaceCandidate for easyshop-redesign-candidate)."
    }
  }

  # Remove a previous stopped instance of this container only.
  $existing = docker ps -a --filter "name=^/$ContainerName$" --format '{{.Names}}'
  if ($existing) { docker rm $ContainerName | Out-Null }

  # Runtime secrets: session first, otherwise copied from the compose app.
  foreach ($name in @('JWT_SECRET', 'MONGODB_URI')) {
    if (-not [Environment]::GetEnvironmentVariable($name, 'Process')) {
      $value = Get-ContainerEnvValue $SourceContainer $name
      if (-not $value) { throw "$name is not set and could not be read from $SourceContainer." }
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
      $value = $null
    }
  }
  if ($env:MONGODB_URI -match 'cosmos|azure|mongodb\.net') { throw 'MONGODB_URI points to a cloud database; refusing to start.' }
  Write-Ok 'Runtime secrets loaded (values not shown)'

  $googleArgs = @()
  if ($PromptGoogle) {
    $env:GOOGLE_CLIENT_ID = Read-Host 'Google Client ID'
    $secure = Read-Host 'Google Client secret' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { $env:GOOGLE_CLIENT_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  }
  if ($env:GOOGLE_CLIENT_ID -and $env:GOOGLE_CLIENT_SECRET) {
    $env:GOOGLE_REDIRECT_URI = $GoogleRedirectUri
    $googleArgs = @('-e', 'GOOGLE_CLIENT_ID', '-e', 'GOOGLE_CLIENT_SECRET', '-e', 'GOOGLE_REDIRECT_URI')
    Write-Ok 'Google OAuth credentials supplied (values not shown)'
  } else {
    Write-Host '[INFO] Google sign-in stays disabled (no GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).' -ForegroundColor Yellow
  }

  $paypalArgs = @()
  if ($PromptPayPal) {
    $env:PAYPAL_CLIENT_ID = Read-Host 'PayPal Client ID'
    $secure = Read-Host 'PayPal Client secret' -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { $env:PAYPAL_CLIENT_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  }
  if ($env:PAYPAL_CLIENT_ID -and $env:PAYPAL_CLIENT_SECRET) {
    if (-not $env:PAYPAL_ENVIRONMENT) { $env:PAYPAL_ENVIRONMENT = 'sandbox' }
    $paypalArgs = @('-e', 'PAYPAL_CLIENT_ID', '-e', 'PAYPAL_CLIENT_SECRET', '-e', 'PAYPAL_ENVIRONMENT')
    Write-Ok "PayPal credentials supplied ($($env:PAYPAL_ENVIRONMENT); values not shown)"
  } else {
    Write-Host '[INFO] PayPal stays disabled (no PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET); cash on delivery only.' -ForegroundColor Yellow
  }

  Write-Step "Starting $ContainerName"
  $runArgs = @(
    'run', '-d', '--name', $ContainerName,
    '--network', $Network,
    '-p', "127.0.0.1:${Port}:3000",
    '--read-only', '--tmpfs', '/tmp:size=64m',
    # Writable cache for next/image (the root filesystem stays read-only).
    '--tmpfs', '/app/.next/cache:size=256m,uid=1001,gid=1001,mode=0700',
    '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true',
    '--memory', '768m', '--cpus', '1.5',
    '--restart', 'unless-stopped',
    '-e', 'NODE_ENV=production', '-e', 'PORT=3000', '-e', 'HOSTNAME=0.0.0.0',
    '-e', 'JWT_SECRET', '-e', 'MONGODB_URI',
    '-e', "NEXTAUTH_URL=http://127.0.0.1:$Port",
    '-e', "APP_URL=http://127.0.0.1:$Port",
    '-e', 'INTERNAL_API_URL=http://127.0.0.1:3000/api',
    '-e', "NEXT_PUBLIC_API_URL=http://127.0.0.1:$Port/api"
  ) + $googleArgs + $paypalArgs + @($Image)
  docker @runArgs | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'docker run failed.' }

  $healthy = $false
  for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 2
    try {
      $res = Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 "http://127.0.0.1:$Port/api/health"
      if ($res.StatusCode -eq 200) { $healthy = $true; break }
    } catch { }
  }
  if (-not $healthy) { throw "Health check failed. See: docker logs $ContainerName" }
  Write-Ok "EasyShop is running at http://127.0.0.1:$Port/"

  if ($OpenBrowser) { Start-Process "http://127.0.0.1:$Port/" }
}
catch {
  Write-Fail $_.Exception.Message
  exit 1
}
finally {
  # Drop secrets from this PowerShell session.
  foreach ($name in @('JWT_SECRET', 'MONGODB_URI', 'GOOGLE_CLIENT_SECRET', 'PAYPAL_CLIENT_SECRET')) {
    [Environment]::SetEnvironmentVariable($name, $null, 'Process')
  }
}
