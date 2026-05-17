# Incident Simulation

## Scenario

Review service fails due to an invalid MongoDB URI.

## Steps

1. Set MONGODB_URI to an invalid host in docker-compose.yml.
2. Run `docker compose up -d --build`.
3. Observe Prometheus alert: ServiceDown.
4. Fix MONGODB_URI and redeploy.

## Expected Outcome

- Review service returns to healthy state.
- API gateway reports normal availability metrics.
