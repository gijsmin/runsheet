variable "environment" {
  type        = string
  description = "Environment name, e.g. dev or prd."
}

variable "name" {
  type        = string
  description = "Base name used for AWS resources."
}

variable "ami_id" {
  type        = string
  description = "AMI ID for the VM. Existing instances should be imported before apply."
}

variable "instance_type" {
  type        = string
  description = "EC2 instance type."
}

variable "ssh_key_name" {
  type        = string
  description = "Existing EC2 key pair name for initial bootstrap access."
}

variable "ssh_user" {
  type        = string
  description = "Default SSH user for the AMI before Ansible creates the deploy user."
  default     = "ubuntu"
}

variable "vpc_id" {
  type        = string
  description = "VPC ID for the instance security group."
}

variable "subnet_id" {
  type        = string
  description = "Subnet ID for the instance."
}

variable "admin_cidrs" {
  type        = list(string)
  description = "CIDR blocks allowed to SSH to the host."

  validation {
    condition     = length(var.admin_cidrs) > 0 && !contains(var.admin_cidrs, "0.0.0.0/0") && !contains(var.admin_cidrs, "::/0")
    error_message = "admin_cidrs must list explicit admin CIDRs and must not open SSH to the world (0.0.0.0/0 or ::/0)."
  }
}

variable "root_volume_size" {
  type        = number
  description = "Root volume size in GiB."
  default     = 80
}

variable "root_volume_type" {
  type        = string
  description = "Root volume type."
  default     = "gp3"
}

variable "enable_elastic_ip" {
  type        = bool
  description = "Create and associate an Elastic IP. Keep false while importing an existing host unless an EIP association is explicitly approved."
  default     = false
}

variable "existing_elastic_ip_allocation_id" {
  type        = string
  description = "Existing EIP allocation ID to associate. Empty means create a new EIP only when enable_elastic_ip is true."
  default     = ""
}

variable "tags" {
  type        = map(string)
  description = "Additional AWS tags."
  default     = {}
}
