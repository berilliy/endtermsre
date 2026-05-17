# Ansible

Use this playbook to install Docker and deploy the stack on the EC2 nodes.

## Usage

1. Update [ansible/inventory.ini](inventory.ini) with your node IPs.
2. Update [ansible/vars.yml](vars.yml) with the repo URL and branch.
3. Run:

```bash
ansible-playbook -i inventory.ini site.yml
```
