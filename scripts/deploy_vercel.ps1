param(
  [string]$projectName = "pushpaka-admin"
)

function Abort([string]$msg){ Write-Host $msg; exit 1 }
if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) { Abort 'Vercel CLI not found. Install with `npm i -g vercel` and re-run.' }

Write-Host "You will be asked to login to Vercel interactively."
vercel login

# Deploy the admin app (Next.js) from web/admin
Push-Location "web/admin"
try {
  vercel --prod --confirm --name $projectName
} finally {
  Pop-Location
}

Write-Host "Vercel deployment triggered for $projectName. Check Vercel dashboard for URL."