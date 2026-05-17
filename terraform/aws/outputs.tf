output "public_ips" {
  description = "Public IPs of the SRE nodes"
  value       = [for instance in aws_instance.sre_nodes : instance.public_ip]
}

output "public_dns" {
  description = "Public DNS of the SRE nodes"
  value       = [for instance in aws_instance.sre_nodes : instance.public_dns]
}
