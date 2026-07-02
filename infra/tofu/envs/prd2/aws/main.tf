module "vm" {
  count = var.enable_prd2 ? 1 : 0

  source = "../../../modules/aws-vm"

  environment                       = var.environment
  name                              = var.name
  ami_id                            = var.ami_id
  instance_type                     = var.instance_type
  ssh_key_name                      = var.ssh_key_name
  ssh_user                          = var.ssh_user
  vpc_id                            = var.vpc_id
  subnet_id                         = var.subnet_id
  admin_cidrs                       = var.admin_cidrs
  root_volume_size                  = var.root_volume_size
  root_volume_type                  = var.root_volume_type
  enable_elastic_ip                 = var.enable_elastic_ip
  existing_elastic_ip_allocation_id = var.existing_elastic_ip_allocation_id

  tags = {
    HostName = "prd2"
    Role     = "standby"
    Worker   = "disabled"
  }
}
