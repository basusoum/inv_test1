# Launch Script for Inventory Stock Application
# This script ensures a clean launch by clearing ports 8002 and 5173 before starting.

Write-Host "--- Inventory Stock Application Launcher ---" -ForegroundColor Yellow

# 1. Clear Port Processes
Write-Host "Step 1: Clearing existing processes on ports 8002 and 5173..." -ForegroundColor Cyan
$ports = @(8002, 5173, 5174)
foreach ($port in $ports) {
    $processes = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess | Unique
    if ($processes) {
        foreach ($pid in $processes) {
            Write-Host "  Closing process $pid on port $port..." -ForegroundColor Gray
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
        }
    }
}

# 2. Sync Data
Write-Host "Step 2: Synchronizing data with setup.js..." -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\frontend\frontend"
node scripts/setup.js
if ($LASTEXITCODE -ne 0) {
    Write-Host "  FAILED: Data synchronization failed. Please check backend/generated_data." -ForegroundColor Red
    exit $LASTEXITCODE
}

# 3. Start Backend
Write-Host "Step 3: Starting Backend on port 8002..." -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\backend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "python recommendation_agent.py" -WindowStyle Normal

# 4. Start Frontend
Write-Host "Step 4: Starting Frontend on port 5173..." -ForegroundColor Cyan
Set-Location -Path "$PSScriptRoot\frontend\frontend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev" -WindowStyle Normal

Write-Host "`nApplication is starting!" -ForegroundColor Green
Write-Host "Backend: http://127.0.0.1:8002"
Write-Host "Frontend: http://localhost:5173"
Write-Host "-------------------------------------------"
