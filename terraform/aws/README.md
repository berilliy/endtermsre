# Terraform (AWS)

This folder provisions a small AWS VPC and EC2 nodes for the SRE demo.

## Usage

1. Create an SSH key pair in AWS and note the key name.
2. Pick a Ubuntu AMI for your region.
3. Run Terraform:

```bash
terraform init
terraform apply -var="key_name=YOUR_KEY" -var="ami_id=YOUR_AMI_ID"
```

The output includes public IPs for the nodes. Use these with Ansible or SSH.
