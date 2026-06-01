param (
    [string]$ServiceName
)

$ErrorActionPreference = "Stop"

# Resolve directories
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$rootDir = (Resolve-Path (Join-Path $scriptDir "..")).Path
$envFile = Join-Path $rootDir ".env"

if (Test-Path $envFile) {
    Write-Host "Loading environment variables from .env..." -ForegroundColor Yellow
    Get-Content $envFile | Where-Object { $_ -notmatch '^\s*#' -and $_ -like '*=*' } | ForEach-Object {
        $name, $value = $_ -split '=', 2
        [System.Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim())
    }
    Write-Host "[OK] Environment variables loaded." -ForegroundColor Green
} else {
    Write-Host "[WARNING] .env file not found. Running with current environment." -ForegroundColor Yellow
}

Write-Host "Starting Spring Boot microservice: $ServiceName on host..." -ForegroundColor Cyan
mvn -pl "services/$ServiceName" spring-boot:run
