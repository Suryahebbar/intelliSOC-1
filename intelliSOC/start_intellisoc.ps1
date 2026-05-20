# IntelliSOC Native Startup Script
Write-Host "=================================================="
Write-Host "Starting IntelliSOC (Native Windows 11)"
Write-Host "=================================================="

# 1. Check for MongoDB
Write-Host "Checking MongoDB status..."
try {
    $mongoTest = Test-NetConnection -ComputerName localhost -Port 27017 -InformationLevel Quiet
    if ($mongoTest) {
        Write-Host "[OK] MongoDB is reachable"
    } else {
        Write-Host "[FAIL] MongoDB is not reachable on localhost:27017"
    }
} catch {
    Write-Host "[ERROR] Could not check MongoDB status"
}

# 2. Start Backend
Write-Host "Starting Backend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; .\venv\Scripts\activate; python app/main.py"

# 3. Start Frontend
Write-Host "Starting Frontend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "Startup commands sent!"
Write-Host "Backend: http://localhost:8000"
Write-Host "Frontend: http://localhost:5173"
Write-Host "Press ENTER to exit this script..."
Read-Host
