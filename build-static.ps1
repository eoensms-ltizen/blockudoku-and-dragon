$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$dist = Join-Path $projectRoot "dist"
$resolvedRoot = [System.IO.Path]::GetFullPath($projectRoot)
$resolvedDist = [System.IO.Path]::GetFullPath($dist)

if (-not $resolvedDist.StartsWith($resolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Invalid dist path: $resolvedDist"
}

if (Test-Path -LiteralPath $dist) {
  Remove-Item -LiteralPath $dist -Recurse -Force
}

New-Item -ItemType Directory -Path $dist | Out-Null

Copy-Item -LiteralPath (Join-Path $projectRoot "index.html") -Destination $dist
Copy-Item -LiteralPath (Join-Path $projectRoot "mobile-test.html") -Destination $dist
Copy-Item -LiteralPath (Join-Path $projectRoot "styles.css") -Destination $dist
Copy-Item -LiteralPath (Join-Path $projectRoot "app.js") -Destination $dist
Copy-Item -LiteralPath (Join-Path $projectRoot "README.md") -Destination $dist -ErrorAction SilentlyContinue
Copy-Item -LiteralPath (Join-Path $projectRoot "assets") -Destination $dist -Recurse
Copy-Item -LiteralPath (Join-Path $projectRoot "db") -Destination $dist -Recurse

Write-Host "Static build ready: $dist"
