terraform {
  required_version = ">= 1.7.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.43"
    }
    kubernetes = {
      source  = "hashicorp/kubernetes"
      version = "~> 2.28"
    }
    helm = {
      source  = "hashicorp/helm"
      version = "~> 2.13"
    }
  }

  backend "s3" {
    bucket         = "PUSHAPKA-terraform-state"
    key            = "production/terraform.tfstate"
    region         = "ap-south-1"
    encrypt        = true
    dynamodb_table = "PUSHAPKA-terraform-locks"
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "PUSHAPKA-platform"
      Environment = var.environment
      ManagedBy   = "terraform"
      Team        = "platform-engineering"
    }
  }
}

# ============================================================
# DATA SOURCES
# ============================================================

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_caller_identity" "current" {}

# ============================================================
# VPC
# ============================================================

module "vpc" {
  source  = "./modules/vpc"

  name             = "PUSHAPKA-${var.environment}"
  cidr             = var.vpc_cidr
  azs              = slice(data.aws_availability_zones.available.names, 0, 3)
  private_subnets  = var.private_subnet_cidrs
  public_subnets   = var.public_subnet_cidrs
  database_subnets = var.database_subnet_cidrs

  enable_nat_gateway     = true
  single_nat_gateway     = var.environment == "staging"
  one_nat_gateway_per_az = var.environment == "production"

  enable_dns_hostnames = true
  enable_dns_support   = true

  enable_flow_log                      = true
  create_flow_log_cloudwatch_iam_role  = true
  create_flow_log_cloudwatch_log_group = true

  # EKS tags
  private_subnet_tags = {
    "kubernetes.io/cluster/PUSHAPKA-${var.environment}" = "shared"
    "kubernetes.io/role/internal-elb"                 = "1"
  }

  public_subnet_tags = {
    "kubernetes.io/cluster/PUSHAPKA-${var.environment}" = "shared"
    "kubernetes.io/role/elb"                           = "1"
  }
}

# ============================================================
# EKS CLUSTER
# ============================================================

module "eks" {
  source  = "./modules/eks"

  cluster_name    = "PUSHAPKA-${var.environment}"
  cluster_version = "1.29"

  vpc_id                   = module.vpc.vpc_id
  subnet_ids               = module.vpc.private_subnets
  control_plane_subnet_ids = module.vpc.private_subnets

  cluster_endpoint_private_access = true
  cluster_endpoint_public_access  = var.environment != "production"

  # Node groups
  eks_managed_node_groups = {
    system = {
      name           = "system"
      instance_types = ["t3.medium"]
      min_size       = 2
      max_size       = 4
      desired_size   = 2
      disk_size      = 50

      labels = { role = "system" }
      taints = [{
        key    = "CriticalAddonsOnly"
        value  = "true"
        effect = "NO_SCHEDULE"
      }]
    }

    services = {
      name           = "services"
      instance_types = ["c5.xlarge", "c5a.xlarge"]
      min_size       = var.environment == "production" ? 3 : 1
      max_size       = var.environment == "production" ? 20 : 5
      desired_size   = var.environment == "production" ? 3 : 1
      disk_size      = 100

      labels = { role = "services" }
    }

    ai_workloads = {
      name           = "ai"
      instance_types = ["c5.2xlarge", "c5a.2xlarge"]
      min_size       = var.environment == "production" ? 2 : 1
      max_size       = var.environment == "production" ? 10 : 3
      desired_size   = 1
      disk_size      = 100

      labels = { role = "ai", "PUSHAPKA.ai/workload" = "true" }
    }
  }

  enable_cluster_creator_admin_permissions = true
}

# ============================================================
# RDS POSTGRESQL + PostGIS
# ============================================================

module "rds" {
  source  = "./modules/rds"

  identifier = "PUSHAPKA-${var.environment}"
  engine     = "postgres"
  engine_version = "16.2"

  db_name  = "PUSHAPKA"
  username = "PUSHAPKA"
  password = var.db_password

  instance_class        = var.environment == "production" ? "db.r6g.2xlarge" : "db.t4g.medium"
  allocated_storage     = var.environment == "production" ? 500 : 50
  max_allocated_storage = var.environment == "production" ? 2000 : 200
  storage_encrypted     = true
  storage_type          = "gp3"
  iops                  = var.environment == "production" ? 12000 : null

  multi_az               = var.environment == "production"
  db_subnet_group_name   = module.vpc.database_subnet_group
  vpc_security_group_ids = [aws_security_group.rds.id]

  # PostGIS extension support
  parameter_group_name = aws_db_parameter_group.PUSHAPKA_pg16.name

  backup_retention_period = var.environment == "production" ? 30 : 7
  backup_window           = "03:00-04:00"
  maintenance_window      = "sun:04:00-sun:05:00"

  deletion_protection = var.environment == "production"
  skip_final_snapshot = var.environment != "production"

  performance_insights_enabled          = true
  performance_insights_retention_period = 7
  monitoring_interval                   = 60
  monitoring_role_arn                   = aws_iam_role.rds_monitoring.arn

  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]

  # Read replicas for production
  replica_count = var.environment == "production" ? 2 : 0
}

resource "aws_db_parameter_group" "PUSHAPKA_pg16" {
  family = "postgres16"
  name   = "PUSHAPKA-${var.environment}-pg16"

  parameter {
    name  = "shared_preload_libraries"
    value = "pg_stat_statements,pg_hint_plan"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "1000"
  }

  parameter {
    name  = "pg_stat_statements.track"
    value = "all"
  }

  parameter {
    name  = "max_connections"
    value = var.environment == "production" ? "500" : "100"
  }
}

# ============================================================
# ELASTICACHE REDIS
# ============================================================

module "elasticache" {
  source  = "./modules/elasticache"

  cluster_id    = "PUSHAPKA-${var.environment}"
  node_type     = var.environment == "production" ? "cache.r7g.xlarge" : "cache.t4g.medium"
  num_cache_nodes = var.environment == "production" ? 3 : 1

  engine_version             = "7.1"
  port                       = 6379
  subnet_group_name          = module.vpc.elasticache_subnet_group
  security_group_ids         = [aws_security_group.redis.id]

  automatic_failover_enabled = var.environment == "production"
  multi_az_enabled           = var.environment == "production"

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token                 = var.redis_auth_token

  snapshot_retention_limit = 5
  snapshot_window          = "04:00-05:00"
}

# ============================================================
# MSK (KAFKA)
# ============================================================

module "msk" {
  source  = "./modules/msk"

  cluster_name           = "PUSHAPKA-${var.environment}"
  kafka_version          = "3.6.0"
  number_of_broker_nodes = var.environment == "production" ? 3 : 1

  broker_node_group_info = {
    instance_type   = var.environment == "production" ? "kafka.m5.xlarge" : "kafka.t3.small"
    client_subnets  = var.environment == "production" ? module.vpc.private_subnets : [module.vpc.private_subnets[0]]
    storage_info    = { ebs_storage_info = { volume_size = var.environment == "production" ? 1000 : 100 } }
    security_groups = [aws_security_group.msk.id]
  }

  encryption_info = {
    encryption_in_transit = {
      client_broker = "TLS"
      in_cluster    = true
    }
  }

  configuration_info = {
    arn      = aws_msk_configuration.PUSHAPKA.arn
    revision = 1
  }
}

resource "aws_msk_configuration" "PUSHAPKA" {
  name           = "PUSHAPKA-${var.environment}"
  kafka_versions = ["3.6.0"]

  server_properties = <<PROPERTIES
auto.create.topics.enable = true
default.replication.factor = ${var.environment == "production" ? 3 : 1}
min.insync.replicas = ${var.environment == "production" ? 2 : 1}
num.partitions = 6
log.retention.hours = 168
log.retention.bytes = 10737418240
message.max.bytes = 5242880
PROPERTIES
}

# ============================================================
# S3 FOR MEDIA STORAGE
# ============================================================

resource "aws_s3_bucket" "PUSHAPKA_media" {
  bucket = "PUSHAPKA-${var.environment}-media-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_versioning" "PUSHAPKA_media" {
  bucket = aws_s3_bucket.PUSHAPKA_media.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "PUSHAPKA_media" {
  bucket = aws_s3_bucket.PUSHAPKA_media.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "PUSHAPKA_media" {
  bucket                  = aws_s3_bucket.PUSHAPKA_media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# CloudFront for media delivery
resource "aws_cloudfront_distribution" "PUSHAPKA_media" {
  origin {
    domain_name              = aws_s3_bucket.PUSHAPKA_media.bucket_regional_domain_name
    origin_id                = "PUSHAPKA-media-s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.PUSHAPKA_media.id
  }

  enabled             = true
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  default_root_object = ""

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "PUSHAPKA-media-s3"
    compress               = true
    viewer_protocol_policy = "redirect-to-https"

    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }

    min_ttl     = 0
    default_ttl = 86400
    max_ttl     = 31536000
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }
}

resource "aws_cloudfront_origin_access_control" "PUSHAPKA_media" {
  name                              = "PUSHAPKA-${var.environment}-media-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# ============================================================
# SECURITY GROUPS
# ============================================================

resource "aws_security_group" "rds" {
  name   = "PUSHAPKA-${var.environment}-rds"
  vpc_id = module.vpc.vpc_id

  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [module.eks.node_security_group_id]
  }
}

resource "aws_security_group" "redis" {
  name   = "PUSHAPKA-${var.environment}-redis"
  vpc_id = module.vpc.vpc_id

  ingress {
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [module.eks.node_security_group_id]
  }
}

resource "aws_security_group" "msk" {
  name   = "PUSHAPKA-${var.environment}-msk"
  vpc_id = module.vpc.vpc_id

  ingress {
    from_port       = 9094
    to_port         = 9094
    protocol        = "tcp"
    security_groups = [module.eks.node_security_group_id]
  }
}

# ============================================================
# OUTPUTS
# ============================================================

output "eks_cluster_endpoint" {
  value       = module.eks.cluster_endpoint
  sensitive   = true
}

output "rds_endpoint" {
  value     = module.rds.db_instance_endpoint
  sensitive = true
}

output "redis_endpoint" {
  value     = module.elasticache.cluster_address
  sensitive = true
}

output "kafka_brokers" {
  value     = module.msk.bootstrap_brokers_tls
  sensitive = true
}

output "media_bucket_name" {
  value = aws_s3_bucket.PUSHAPKA_media.id
}

output "cloudfront_domain" {
  value = aws_cloudfront_distribution.PUSHAPKA_media.domain_name
}

