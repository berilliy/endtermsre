# System Architecture

## Services

- API Gateway (8080)
- Auth Service (4001)
- User Service (4002)
- Review Service (4003)
- Catalog Service (4004)
- Media Service (4005)
- Notification Service (4006)
- MongoDB (27017)
- Frontend (80)
- Prometheus (9090)
- Grafana (3000)

## Flow

User -> Frontend -> API Gateway -> Microservices -> MongoDB

## Notes

- The gateway handles routing and CORS.
- Each service exposes /health and /metrics for monitoring.
- Media files are served from the media folder via the media service.
