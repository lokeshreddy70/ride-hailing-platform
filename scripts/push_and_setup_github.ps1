param(
  [string]$githubUser = "lokeshreddy70",
  [string]$repo = "pushpaka",
  [switch]$Private
)

function Abort([string]$msg){ Write-Host $msg; exit 1 }

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { Abort 'GitHub CLI `gh` not found. Install from https://cli.github.com/ and re-run.' }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Abort 'git not found. Install git and re-run.' }

Write-Host "Checking GitHub auth..."
gh auth status 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Please authenticate with GitHub CLI now..."
  gh auth login
}

$visibility = if ($Private) { 'private' } else { 'public' }
$full = "$githubUser/$repo"
Write-Host "Creating GitHub repo $full ($visibility)..."
# Create repo (no-op if exists)
$createArgs = @($full, "--$visibility", "--confirm")
gh repo create @createArgs

# Initialize git and push
if (-not (Test-Path .git)) {
  git init
}

git add -A
try {
  git commit -m "chore: initial monorepo scaffold" -q
} catch {
  Write-Host "No changes to commit or commit failed: $_"
}

git branch -M main
# prefer SSH remote if user has SSH set up, otherwise use HTTPS
$sshRemote = "git@github.com:$full.git"
$httpsRemote = "https://github.com/$full.git"

# Remove existing origin if present
git remote remove origin 2>$null

# Try to add SSH remote
try {
  git remote add origin $sshRemote
  Write-Host "Added SSH remote $sshRemote"
} catch {
  git remote add origin $httpsRemote
  Write-Host "Added HTTPS remote $httpsRemote"
}

Write-Host "Pushing to origin main..."
git push -u origin main --force

Write-Host "Repository pushed: https://github.com/$full"
Write-Host "Next steps: run 'scripts/deploy_vercel.ps1' to deploy the admin app to Vercel (interactive login required) or provide AWS creds to run Terraform for backend."