<#
.SYNOPSIS
  Stops the local EasyShop electronics candidate container.

.DESCRIPTION
  Stops and removes only the named application container. The image, the
  compose stack, MongoDB and every Docker volume are left untouched.
  -RestoreCandidate starts the earlier easyshop-redesign-candidate again if
  it exists.
#>
[CmdletBinding()]
param(
  [string]$ContainerName = 'easyshop-electronics',
  [switch]$RestoreCandidate
)

$ErrorActionPreference = 'Stop'
function Write-Ok([string]$Message) { Write-Host "[ OK ] $Message" -ForegroundColor Green }
function Write-Fail([string]$Message) { Write-Host "[FAIL] $Message" -ForegroundColor Red }

try {
  $existing = docker ps -a --filter "name=^/$ContainerName$" --format '{{.Names}}'
  if (-not $existing) {
    Write-Ok "$ContainerName is not running"
  } else {
    docker stop $ContainerName | Out-Null
    docker rm $ContainerName | Out-Null
    Write-Ok "$ContainerName stopped and removed (image and volumes kept)"
  }

  if ($RestoreCandidate) {
    $candidate = docker ps -a --filter 'name=^/easyshop-redesign-candidate$' --format '{{.Names}}'
    if ($candidate) {
      docker start easyshop-redesign-candidate | Out-Null
      Write-Ok 'easyshop-redesign-candidate started again'
    } else {
      Write-Fail 'easyshop-redesign-candidate does not exist'
    }
  }
}
catch {
  Write-Fail $_.Exception.Message
  exit 1
}
