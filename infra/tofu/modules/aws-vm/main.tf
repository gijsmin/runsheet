locals {
  tags = merge(
    {
      Environment = var.environment
      ManagedBy   = "opentofu"
      Project     = "runsheet"
      Name        = var.name
    },
    var.tags,
  )

  eip_allocation_id = var.enable_elastic_ip ? (
    var.existing_elastic_ip_allocation_id != "" ? var.existing_elastic_ip_allocation_id : one(aws_eip.this[*].allocation_id)
  ) : null
}

resource "aws_security_group" "this" {
  name        = "${var.name}-sg"
  description = "Runsheet ${var.environment} host ingress"
  vpc_id      = var.vpc_id

  tags = local.tags
}

resource "aws_vpc_security_group_ingress_rule" "ssh" {
  for_each = toset(var.admin_cidrs)

  security_group_id = aws_security_group.this.id
  cidr_ipv4         = each.value
  from_port         = 22
  to_port           = 22
  ip_protocol       = "tcp"
  description       = "SSH from approved admin CIDR"
}

resource "aws_vpc_security_group_ingress_rule" "http" {
  security_group_id = aws_security_group.this.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 80
  to_port           = 80
  ip_protocol       = "tcp"
  description       = "HTTP for kamal-proxy and ACME"
}

resource "aws_vpc_security_group_ingress_rule" "https" {
  security_group_id = aws_security_group.this.id
  cidr_ipv4         = "0.0.0.0/0"
  from_port         = 443
  to_port           = 443
  ip_protocol       = "tcp"
  description       = "HTTPS for kamal-proxy"
}

resource "aws_vpc_security_group_egress_rule" "all" {
  security_group_id = aws_security_group.this.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
  description       = "Outbound internet access"
}

resource "aws_instance" "this" {
  ami                         = var.ami_id
  instance_type               = var.instance_type
  subnet_id                   = var.subnet_id
  key_name                    = var.ssh_key_name
  vpc_security_group_ids      = [aws_security_group.this.id]
  associate_public_ip_address = !var.enable_elastic_ip

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    volume_size           = var.root_volume_size
    volume_type           = var.root_volume_type
    encrypted             = true
    delete_on_termination = false
  }

  lifecycle {
    prevent_destroy = true
  }

  tags = local.tags
}

resource "aws_eip" "this" {
  count = var.enable_elastic_ip && var.existing_elastic_ip_allocation_id == "" ? 1 : 0

  domain = "vpc"
  tags   = merge(local.tags, { Name = "${var.name}-eip" })
}

resource "aws_eip_association" "this" {
  count = var.enable_elastic_ip ? 1 : 0

  instance_id   = aws_instance.this.id
  allocation_id = local.eip_allocation_id
}
