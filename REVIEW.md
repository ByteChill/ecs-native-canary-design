# Team review / PoC checklist

- [ ] Confirm native CANARY and pause hooks available in target region and provider version.
- [ ] Verify two pre-shift pauses, exact hook IDs and phase detection without invocation count.
- [ ] Validate 0 → canary → 100 weights, health checks, bake and cleanup.
- [ ] Verify reject, approval expiry, hook timeout, alarms and failed rollback alerting.
- [ ] Verify duplicate events, retry, stale approval and crash-before-export recovery.
- [ ] Validate QUEUED behavior and exclusion of external deployment writers.
- [ ] Run two consecutive deployments; verify TG rotation and Terraform apply safety.
- [ ] Check IAM boundaries, capacity, cost, rule isolation and artifact retention.
- [ ] Agree operational owner, approval deadline and escalation policy.

No live AWS tests have been performed. Examples are illustrative and require adaptation.
