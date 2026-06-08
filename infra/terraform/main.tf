// Terraform bootstrap for Pushpaka (placeholder)
// Fill AWS provider credentials and backend configuration before apply.

terraform {
  required_version = ">= 1.5.0"
}

provider "aws" {
  region = "ap-south-1"
}

// Resources to add: VPC, EKS, ECR, S3, IAM
