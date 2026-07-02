variable "enable_prd2" {
  type        = bool
  description = "Create the prd2 standby VM. Must stay false until the manual failover plan is approved."
  default     = false
}

variable "environment" {
  type = string
}

variable "aws_region" {
  type = string
}

variable "name" {
  type = string
}

variable "ami_id" {
  type = string
}

variable "instance_type" {
  type = string
}

variable "ssh_key_name" {
  type = string
}

variable "ssh_user" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "subnet_id" {
  type = string
}

variable "admin_cidrs" {
  type = list(string)
}

variable "root_volume_size" {
  type = number
}

variable "root_volume_type" {
  type = string
}

variable "enable_elastic_ip" {
  type = bool
}

variable "existing_elastic_ip_allocation_id" {
  type = string
}
