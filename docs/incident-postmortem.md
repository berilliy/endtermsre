# Incident Postmortem

## Summary

- Incident: Review service outage due to invalid MongoDB URI
- Impact: Users could not load or create reviews
- Duration: 18 minutes

## Timeline

- 10:00 - Deployment completed
- 10:02 - Prometheus alert fired (ServiceDown)
- 10:05 - Investigation started
- 10:10 - Root cause identified
- 10:18 - Service restored

## Root Cause

The review service was deployed with an incorrect MONGODB_URI value. The service failed to connect and exited repeatedly.

## Resolution

- Updated the MONGODB_URI environment variable
- Restarted the review service
- Verified health and metrics endpoints

## Lessons Learned

- Add startup checks for database connectivity
- Add config validation to CI

## Action Items

- Add a config validation script to the pipeline
- Add runbook steps for database connectivity issues
