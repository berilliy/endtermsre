# Runbook

## Health Checks

- Gateway: GET /health
- Auth: GET /health
- User: GET /health
- Review: GET /health
- Catalog: GET /health
- Media: GET /health
- Notification: GET /health

## Common Fixes

- Restart service: docker compose restart <service>
- Check logs: docker compose logs -f <service>
- Verify metrics: GET /metrics
