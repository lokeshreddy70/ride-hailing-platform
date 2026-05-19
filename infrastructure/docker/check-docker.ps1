$dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerCmd) {
    Write-Host "Docker is already available at: $($dockerCmd.Source)"
    Write-Host "Version: $(docker --version)"
    exit 0
}

Write-Host 'Docker is not installed or not available in PATH.' -ForegroundColor Yellow
Write-Host 'This helper script will download the Docker Desktop installer and launch it for you.'

$downloadUrl = 'https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe'
$installerPath = Join-Path $env:TEMP 'Docker Desktop Installer.exe'

try {
    Write-Host "Downloading Docker Desktop installer from: $downloadUrl"
    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath -UseBasicParsing -ErrorAction Stop
    Write-Host "Downloaded Docker Desktop installer to: $installerPath"
} catch {
    Write-Host 'Failed to download Docker Desktop installer automatically.' -ForegroundColor Red
    Write-Host 'Open the Docker Desktop download page manually:'
    Write-Host 'https://www.docker.com/get-started'
    exit 1
}

try {
    Write-Host 'Launching Docker Desktop installer...'
    Start-Process -FilePath $installerPath -ArgumentList '/quiet' -Wait
    Write-Host 'Installer launched. Follow the installer prompts if necessary.'
    Write-Host 'After installation completes, re-open this terminal and run the script again.'
} catch {
    Write-Host 'Failed to launch Docker Desktop installer automatically.' -ForegroundColor Red
    Write-Host "Installer is available at: $installerPath"
    Write-Host 'Please run it manually with administrator privileges.'
    exit 1
}
