# PowerShell script to set Tesseract environment variables for Windows
# Run this script: .\setup_tesseract.ps1

$tesseractPath = "C:\Program Files\Tesseract-OCR"
$tesseractExe = "$tesseractPath\tesseract.exe"
$tessdataPath = "$tesseractPath\tessdata"

# Check if Tesseract exists
if (Test-Path $tesseractExe) {
    Write-Host "Found Tesseract at: $tesseractExe" -ForegroundColor Green
    
    # Set environment variable for current session
    $env:TESSERACT_CMD = $tesseractExe
    $env:TESSDATA_PREFIX = $tessdataPath
    
    Write-Host "Set TESSERACT_CMD = $tesseractExe" -ForegroundColor Green
    Write-Host "Set TESSDATA_PREFIX = $tessdataPath" -ForegroundColor Green
    
    # Set permanently (requires admin)
    try {
        [Environment]::SetEnvironmentVariable("TESSERACT_CMD", $tesseractExe, "User")
        [Environment]::SetEnvironmentVariable("TESSDATA_PREFIX", $tessdataPath, "User")
        Write-Host "Permanently set environment variables (User scope)" -ForegroundColor Green
        
        # Also add to PATH if not already there
        $currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
        if ($currentPath -notlike "*$tesseractPath*") {
            [Environment]::SetEnvironmentVariable("Path", "$currentPath;$tesseractPath", "User")
            Write-Host "Added Tesseract to PATH" -ForegroundColor Green
        } else {
            Write-Host "Tesseract already in PATH" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "Could not set permanent environment variables: $_" -ForegroundColor Yellow
        Write-Host "Variables are set for current session only." -ForegroundColor Yellow
        Write-Host "Please restart your terminal/IDE for permanent changes." -ForegroundColor Yellow
    }
    
    Write-Host "`nSetup complete! Please restart your backend server." -ForegroundColor Cyan
} else {
    Write-Host "Tesseract not found at: $tesseractExe" -ForegroundColor Red
    Write-Host "Please install Tesseract OCR first:" -ForegroundColor Yellow
    Write-Host "  Download from: https://github.com/UB-Mannheim/tesseract/wiki" -ForegroundColor Yellow
}

