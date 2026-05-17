# Capacity Planning

## Observations

- Review and media services are the most frequently accessed.
- MongoDB CPU and disk IOPS increase with review volume.
- Catalog service depends on external API latency.

## Strategies

- Scale API gateway and review service horizontally (replicas).
- Add resource requests/limits for review and media services.
- Introduce MongoDB indexes on album and user fields.
- Cache catalog responses in the gateway or a cache layer.

## Scaling Targets

- Gateway: 2 replicas baseline, scale to 4 under load
- Review service: 2 replicas baseline, scale to 5 under load
- Media service: 1 replica baseline, scale to 3 under load
