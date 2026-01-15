# Start Both Servers
Write-Host "Starting GraphRAG Engine..." -ForegroundColor Cyan
Write-Host ""

# Start Backend
Write-Host "Starting Backend Server..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-File", "C:\graphrag_engine\start-backend.ps1"

# Wait a moment
Start-Sleep -Seconds 2

# Start Frontend
Write-Host "Starting Frontend Server..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-File", "C:\graphrag_engine\start-frontend.ps1"

Write-Host ""
Write-Host "✅ Both servers are starting!" -ForegroundColor Green
Write-Host ""
Write-Host "Access your application:" -ForegroundColor Cyan
Write-Host "  🌐 Frontend:    http://localhost:3000" -ForegroundColor White
Write-Host "  🔧 Backend API: http://localhost:8000" -ForegroundColor White
Write-Host "  📚 API Docs:    http://localhost:8000/docs" -ForegroundColor White
Write-Host "  ❤️  Health:      http://localhost:8000/health" -ForegroundColor White
Write-Host ""
Write-Host "Wait 10-15 seconds for servers to fully initialize." -ForegroundColor Yellow

