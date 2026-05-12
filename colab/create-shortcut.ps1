# Run this once to create a "Colab" shortcut on your Desktop.
# Right-click → Run with PowerShell

$colabDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbsFile   = Join-Path $colabDir "start-colab.vbs"
$desktop   = [Environment]::GetFolderPath("Desktop")
$shortcut  = Join-Path $desktop "Colab.lnk"

$ws  = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut($shortcut)

$lnk.TargetPath       = "wscript.exe"
$lnk.Arguments        = "`"$vbsFile`""
$lnk.WorkingDirectory = $colabDir
$lnk.Description      = "Start Colab collaborative workspace"
$lnk.IconLocation     = "shell32.dll,23"   # globe/network icon

$lnk.Save()

Write-Host ""
Write-Host "  Shortcut created on your Desktop: Colab.lnk" -ForegroundColor Green
Write-Host "  Double-click it to launch Colab at http://localhost:3001" -ForegroundColor Cyan
Write-Host ""
