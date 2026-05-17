# End Term Project

## 1. Title
End-to-End Implementation of Site Reliability Engineering Practices in a Multi-Orchestrated Microservices Infrastructure Using Docker Swarm, Kubernetes, Terraform, and Ansible

## 2. Abstract
This project presents a comprehensive implementation of Site Reliability Engineering (SRE) principles applied to a distributed microservices-based system. The system integrates containerization, multi-platform orchestration, monitoring, infrastructure provisioning, configuration management, incident response, and capacity planning. The architecture consists of more than five independent microservices deployed using both Docker Swarm and Kubernetes to demonstrate comparative orchestration strategies. Infrastructure provisioning is performed using Terraform, while system configuration and deployment automation are managed using Ansible. Observability is achieved through Prometheus and Grafana, enabling real-time monitoring and alerting. A simulated incident is introduced to evaluate system resilience, followed by a structured postmortem analysis. Additionally, automation mechanisms and capacity planning strategies are implemented to enhance reliability and scalability. This project demonstrates a full SRE lifecycle, including system setup, monitoring, incident management, automation, and performance optimization.

## 3. Objectives
1. Design and deploy a distributed microservices architecture (6+ services).
2. Implement multi-orchestration using Docker Swarm and Kubernetes.
3. Provision infrastructure using Terraform.
4. Automate configuration and deployment using Ansible.
5. Define SLIs and SLOs.
6. Implement monitoring and alerting systems.
7. Simulate and resolve production incidents.
8. Conduct postmortem analysis.
9. Implement automation and capacity planning strategies.

## 4. System Overview
The system is a scalable web-based microservices application designed for SRE demonstration.

### Microservices (6+)
- Authentication Service - user login and security
- Product Service - product catalog management
- Order Service - order processing
- Payment Service - payment handling simulation
- Notification Service - email or alert simulation
- User Profile Service - user data management

### Supporting Components
- Frontend - Nginx-based web interface
- Database - PostgreSQL
- Optional Message Broker - Redis or RabbitMQ
- Monitoring - Prometheus and Grafana

## 5. Assignment Integration
### Assignment 1 - Environment Setup
- Docker environment setup
- Containerized services
- Docker Compose orchestration using [docker-compose.yml](docker-compose.yml)

### Assignment 2 - SLI/SLO Design
SLIs:
- Availability
- Latency
- Error rate
- Request success rate

SLOs:
- Availability >= 99%
- Latency <= 200 ms
- Error rate <= 1%

### Assignment 3 - Monitoring
- Prometheus metrics collection using [prometheus/prometheus.yml](prometheus/prometheus.yml)
- Grafana dashboards
- Alert configuration

### Midterm Project
- Initial microservices implementation
- Functional system deployment

### Assignment 4 - Incident Response
- Simulated Order Service failure
- Root cause analysis
- Recovery process

### Assignment 5 - Infrastructure as Code
- Terraform-based provisioning
- Automated VM creation

### Assignment 6 - Automation and Capacity Planning
- Automated deployment
- Health checks and restart policies
- Load analysis and scaling strategies

## 6. Multi-Orchestration Architecture
### 6.1 Docker Swarm
Used for:
- Simple clustering
- Service replication
- Fast deployment

Commands:
```bash
docker swarm init
docker stack deploy -c docker-compose.yml app
```

### 6.2 Kubernetes
Used for:
- Advanced orchestration
- Auto-scaling
- Self-healing
- Declarative deployments

Components:
- Pods
- Deployments
- Services
- ConfigMaps

### 6.3 Justification
Using both platforms enables:
- Comparative analysis of orchestration tools
- Demonstration of flexibility in deployment
- Deeper understanding of SRE infrastructure design

## 7. Infrastructure Provisioning (Terraform)
Terraform is used to:
- Provision cloud infrastructure (VMs)
- Configure networking and access rules
- Ensure reproducibility

Key benefits:
- Declarative configuration
- Version control
- Automated provisioning

## 8. Configuration Management (Ansible)
Ansible automates:
- Installation of Docker and Kubernetes
- Node configuration
- Deployment of services
- Monitoring setup

Tasks:
- Install dependencies
- Configure environment
- Deploy application stack
- Configure monitoring tools

## 9. System Architecture
User
|
Frontend (Nginx)
|
API Gateway
|
+--------------------------------------+
| Microservices                         |
|--------------------------------------|
| Auth | Product | Order | Payment     |
| Notification | User Profile          |
+--------------------------------------+
|
PostgreSQL / Redis

Monitoring:
Prometheus -> Grafana
Infrastructure:
Terraform -> VM provisioning
Configuration:
Ansible -> setup and deployment
Orchestration:
Docker Swarm + Kubernetes

## 10. Monitoring and Observability
Tools:
- Prometheus - metrics collection
- Grafana - visualization

Metrics:
- CPU usage
- Memory usage
- Request rate
- Error rate
- Service uptime

## 11. Incident Simulation
Scenario:
- Order Service fails due to incorrect database configuration

Impact:
- Order creation unavailable
- Partial service degradation

Response:
- Detection via monitoring
- Log analysis
- Configuration fix
- Service restart

Outcome:
- System restored
- Metrics normalized
