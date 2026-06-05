param(
  [string]$RepoUrl = "https://github.com/eoensms-ltizen/blockudoku-pad-pages.git",
  [string]$Branch = "main"
)

$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $projectRoot "dist"
$deploy = Join-Path $projectRoot ".deploy-pages"

& powershell -ExecutionPolicy Bypass -File (Join-Path $projectRoot "build-static.ps1")

if (Test-Path -LiteralPath $deploy) {
  Remove-Item -LiteralPath $deploy -Recurse -Force
}

New-Item -ItemType Directory -Path $deploy | Out-Null
Copy-Item -Path (Join-Path $dist "*") -Destination $deploy -Recurse

Push-Location $deploy
try {
  git init -b $Branch
  git config user.name "eoensms"
  git config user.email "eoensms@gmail.com"
  git add .
  git commit -m "Deploy static game"
  git remote add origin $RepoUrl
  git push -u origin $Branch --force
}
finally {
  Pop-Location
}

Write-Host "Deployed to $RepoUrl on branch $Branch"
