# SLI and SLO

## SLIs

1. Availability: successful requests / total requests
2. Latency: P95 request duration
3. Error rate: 5xx responses / total requests
4. Request success rate: non-5xx responses / total requests

## SLOs

- Availability >= 99.0%
- P95 latency <= 200 ms (gateway)
- Error rate <= 1.0%

## Prometheus Queries

- Availability: sum(rate(http_requests_total{job="api-gateway",status_code!~"5.."}[5m])) / sum(rate(http_requests_total{job="api-gateway"}[5m]))
- P95 latency: histogram_quantile(0.95, sum by (le) (rate(http_request_duration_seconds_bucket{job="api-gateway"}[5m])))
- Error rate: sum(rate(http_requests_total{job="api-gateway",status_code=~"5.."}[5m])) / sum(rate(http_requests_total{job="api-gateway"}[5m]))
