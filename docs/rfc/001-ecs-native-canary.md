# RFC 001 — ECS native canary with explicit promotion

Status: Proposed. This is a design, not production-ready implementation. Validate the pause lifecycle, API parameters, supported timeout limits, provider version and IAM in a sandbox.

## Scope and decision

An upstream CI publishes images to ECR and updates image references in GitHub. Each repo maps to exactly one service and one CodePipeline. Existing shared ALB has one path-based production rule and one TG per service. Preserve the listener, path, priority and service. Add an alternate TG and configure ECS native CANARY. No separate deployment database, Step Functions or direct ALB mutation by pipeline.

```mermaid
flowchart TD
  L[Shared ALB listener] --> R[Existing path rule]
  R -->|90% example| A[Current revision TG]
  R -->|10% example| B[Target revision TG]
  E[ECS service] -. controls weights .-> R
  E -. manages tasks .-> A
  E -. manages tasks .-> B
```

TG roles alternate after promotion; never assume fixed blue/green identity. Configured weights are not measured traffic shares.

## Pipeline

```mermaid
flowchart TD
  S[Source] --> P[Prepare]
  P --> C[Canary: start and verify]
  C --> H[First pause: validate and continue]
  H --> B[Canary bake]
  B --> W[Second pause: export context]
  W --> A{Manual approval}
  A -->|Approve| V[Promote and verify]
  A -->|Reject or timeout| R[EventBridge rollback handler]
  R --> E[ECS rollback]
  V --> F[Final bake and cleanup]
```

The two-pause sequence is the proposed integration contract, subject to PoC. Use a PAUSE lifecycle hook at PRE_PRODUCTION_TRAFFIC_SHIFT. First pause: verify target health and zero production weight, then continue. Second pause: verify canary weight and completed bake; return CodeBuild success and persist exact hook context. Manual approval does not hold a CodeBuild worker. Promote validates context and calls ContinueServiceDeployment, then waits for terminal success. Do not use invocation count as proof of phase.

```mermaid
sequenceDiagram
 participant P as CodePipeline
 participant R as Runner
 participant E as ECS
 participant A as ALB
 P->>R: Prepare and Canary
 R->>E: Register task definition / UpdateService
 E-->>R: First pause
 R->>E: Continue verified first hook
 E->>A: Shift canary weights
 E-->>R: Second pause after bake
 R-->>P: Deployment and hook context
 alt Approved
 P->>R: Promote
 R->>E: Continue exact hook
 E->>A: Full target weight
 else Rejected or expired
 P-->>R: Failure event to rollback handler
 R->>E: Rollback exact deployment
 E->>A: Restore previous revision
 end
```

## Runner contract

Python, boto3, Pydantic v2 CLI. Commands validate, prepare, canary, promote, rollback, status. One CodeBuild project per pipeline, shared runner image. DEPLOY_ACTION selects command. Use QUEUED execution mode and exclude other deployment writers. Validate YAML target against fixed pipeline environment and IAM. Render images by container name, preserve unrelated task definition fields, strip response-only fields before registration. Prefer immutable image digests. Reject unknown fields; allowlist service settings; runner injects lifecycle hooks, preserving compatible existing hooks. No user override of loadBalancers, deploymentController, network, taskDefinition or hooks. Avoid desiredCount changes with autoscaling.

Artifact context: pipeline name/execution ID, source commit, region/cluster/service, previous and target task definition ARN, deployment ARN, hook ID, canary percent, expiry. Export display variables for approval; artifacts are authoritative context, ECS is authoritative runtime state. Use execution-scoped artifact keys; persist deployment identity early to recover crash before export. Retry by reconciling exact revision, deployment and live weights. Never promote stale hooks or act on unrelated deployment.

## Ownership and security

| Owner | Responsibility |
|---|---|
| Terraform | ALB, TGs, initial weighted rule, IAM, pipeline |
| ECS | Runtime weights, task registration, health, rollback |
| Runner | Validate config, register task definition, ECS calls, read ALB rules |
| CodePipeline | Source, artifacts, queue, manual approval |
| EventBridge/Lambda | Execution-scoped failure recovery |
| Approver | Review metrics, image, deployment and expiry |

ECS infrastructure role trusts ecs.amazonaws.com and uses AmazonECSInfrastructureRolePolicyForLoadBalancers (review least privilege). Runner has no ModifyRule; scope ECS actions and iam:PassRole to required roles where supported. Separate approver from deployment writer. Encrypt artifacts and limit access. No secrets in source.

## Migration

1. Stabilize existing service, inventory health checks, networking, quotas and capacity.
2. Create alternate TG matching existing configuration.
3. Apply weighted forward action 100/0, retaining rule path and priority.
4. Configure ECS loadBalancers advancedConfiguration: alternateTargetGroupArn, productionListenerRule, roleArn. Set CANARY deployment strategy. Keep current task definition; omit pause hook during migration.
5. Verify stability; migration may trigger deployment. Test Terraform plan for replacement risk.
6. After initial rule change, suppress runtime action drift in Terraform. Review broad ignore_changes impact, task_definition/deployment_configuration ownership and TG role drift. Never reset live weights.
7. Enable new pipeline after sandbox validation.

## Failure handling

Reject stops pipeline; do not expect Promote to run. EventBridge failure events invoke shared rollback handler, which correlates execution and exact deployment context (including action execution records if needed). Configure independent hook timeout rollback. Approval deadline must precede hook expiry with safety margin; example 120 minutes is not a verified service limit. Verify terminal rollback and alert if unresolved. Handle duplicate events, races with promotion, missing artifacts, alarms, and failed rollback. No automatic continuation on ambiguous state.

## References

- [ECS developer guide](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/)
- [ContinueServiceDeployment API](https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_ContinueServiceDeployment.html)
- [UpdateService API](https://docs.aws.amazon.com/AmazonECS/latest/APIReference/API_UpdateService.html)
- [CodePipeline manual approvals](https://docs.aws.amazon.com/codepipeline/latest/userguide/approvals.html)
