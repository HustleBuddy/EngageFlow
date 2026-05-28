# ==============================================================================
# EngageFlow CX Platform Bootstrapper (Windows PowerShell)
# ==============================================================================
$ErrorActionPreference = "Stop"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "        EngageFlow CX Platform Local Workspace Bootstrapper            " -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

# Helper to check if a command exists
function Test-CommandExists {
    param (
        [string]$Command,
        [string]$Name,
        [bool]$Required
    )
    
    $exists = Get-Command $Command -ErrorAction SilentlyContinue
    if ($exists) {
        # Try to get version
        $versionInfo = ""
        try {
            $versionInfo = & $Command --version 2>&1 | Select-Object -First 1
        } catch {}
        Write-Host "  [✓] $Name is installed: $versionInfo" -ForegroundColor Green
        return $true
    } else {
        if ($Required) {
            Write-Host "  [✗] $Name is REQUIRED but was not found." -ForegroundColor Red
            return $false
        } else {
            Write-Host "  [!] $Name is optional but recommended." -ForegroundColor Yellow
            return $true
        }
    }
}

Write-Host "`n[1/4] Verifying local development tools..." -ForegroundColor Cyan
$failed = $false

if (-not (Test-CommandExists -Command "docker" -Name "Docker CLI" -Required $true)) { $failed = $true }
if (-not (Test-CommandExists -Command "docker-compose" -Name "Docker Compose CLI" -Required $true)) { $failed = $true }
if (-not (Test-CommandExists -Command "java" -Name "Java Development Kit (21+)" -Required $true)) { $failed = $true }
if (-not (Test-CommandExists -Command "mvn" -Name "Apache Maven Build Tool" -Required $true)) { $failed = $true }
Test-CommandExists -Command "node" -Name "Node.js (for web apps)" -Required $false | Out-Null

if ($failed) {
    Write-Host "`nError: One or more required tools are missing. Please install them and try again." -ForegroundColor Red
    exit 1
}

Write-Host "`n[2/4] Setting up local configuration variables..." -ForegroundColor Cyan
$envFile = Join-Path $PSScriptRoot "..\.env"
$envExample = Join-Path $PSScriptRoot "..\.env.example"

if (-not (Test-Path $envFile)) {
    Write-Host "  Creating local .env file from template..." -ForegroundColor Yellow
    Copy-Item $envExample $envFile
    Write-Host "  [✓] .env file generated successfully." -ForegroundColor Green
} else {
    Write-Host "  [✓] .env file already exists. Skipping creation to preserve custom edits." -ForegroundColor Green
}

Write-Host "`n[3/4] Compiling Java Services (Maven Packaging)..." -ForegroundColor Cyan
Write-Host "Running Maven compilation to generate executable JAR artifacts. This prevents Docker volume/copy errors during startup." -ForegroundColor Yellow

$mavenProcess = Start-Process mvn -ArgumentList "clean package -DskipTests" -WorkingDirectory (Resolve-Path "$PSScriptRoot\..").Path -NoNewWindow -PassThru -Wait

if ($mavenProcess.ExitCode -eq 0) {
    Write-Host "  [✓] Maven packaging completed successfully." -ForegroundColor Green
} else {
    Write-Host "`nError: Maven compilation failed with exit code $($mavenProcess.ExitCode). Please check the logs above." -ForegroundColor Red
    exit 1
}

Write-Host "`n[4/4] Workspace Bootstrap Complete!" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "Ready to start the platform! Run one of the following:"
Write-Host "  - make infra  : Starts only datastores and observability (Recommended: run services locally in your IDE)" -ForegroundColor Green
Write-Host "  - make up     : Starts everything in fully containerized Docker Compose" -ForegroundColor Green
Write-Host "  - make info   : Inspect URLs, ports, and console access details" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Cyan
