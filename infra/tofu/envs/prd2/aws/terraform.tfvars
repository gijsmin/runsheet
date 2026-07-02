enable_prd2 = false

# Placeholders are unused while enable_prd2=false. Replace only when prd2 creation is approved.
environment                       = "prd"
aws_region                        = "eu-central-1"
name                              = "run-prd2"
ami_id                            = "ami-00000000000000000"
instance_type                     = "t3a.large"
ssh_key_name                      = "run-sh-key"
ssh_user                          = "ubuntu"
vpc_id                            = "vpc-REPLACE_WHEN_PRD2_IS_ENABLED"
subnet_id                         = "subnet-REPLACE_WHEN_PRD2_IS_ENABLED"
admin_cidrs                       = ["CHANGE_ME/32"]
root_volume_size                  = 120
root_volume_type                  = "gp3"
enable_elastic_ip                 = false
existing_elastic_ip_allocation_id = ""
