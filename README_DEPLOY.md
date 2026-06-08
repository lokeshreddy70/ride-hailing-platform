Pushpaka — Deploy instructions

1) Push to GitHub (run locally on your laptop)

PowerShell (run from repo root):

```powershell
# ensure GitHub CLI and git are installed
scripts\push_and_setup_github.ps1 -githubUser lokeshreddy70 -repo pushpaka -Private
```

This will:
- prompt you to authenticate with `gh` interactively
- create `lokeshreddy70/pushpaka` (private)
- commit and push the current code to `main`

2) Deploy Admin app to Vercel

Install Vercel CLI and run:

```powershell
npm i -g vercel
scripts\deploy_vercel.ps1 -projectName pushpaka-admin
```

This will prompt you to login to Vercel and deploy `web/admin` as a Vercel project.

3) Backend infra (optional: AWS)

The repo contains `infra/terraform/main.tf` as a placeholder. To provision backend (EKS, ECR, S3) you or I will need AWS credentials. I can prepare full Terraform modules and an automated GH Actions workflow to run Terraform if you provide an AWS IAM user or allow me to run it.

Security note: Do not paste secrets into chat. Use `gh auth login` and `vercel login` interactive flows, or store secrets in GitHub Secrets / Vercel Environment variables.
