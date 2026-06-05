$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 5173
$adminUrl = "http://127.0.0.1:$port/admin.html"

function Test-AdminServer {
  try {
    $response = Invoke-WebRequest -Uri $adminUrl -UseBasicParsing -TimeoutSec 2
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

Set-Location $projectRoot

if (-not (Test-AdminServer)) {
  Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $projectRoot -WindowStyle Hidden

  $ready = $false
  for ($i = 0; $i -lt 20; $i += 1) {
    Start-Sleep -Milliseconds 300
    if (Test-AdminServer) {
      $ready = $true
      break
    }
  }

  if (-not $ready) {
    throw "Admin server did not start on $adminUrl"
  }
}

Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "start", "", $adminUrl -WindowStyle Hidden
Write-Host "Admin opened: $adminUrl"
