# ADR 001 — ECS owns runtime traffic weights

Status: Proposed.

Use the existing ALB path rule with two weighted TGs. Terraform initializes infrastructure; ECS manages runtime weights through its infrastructure role. Pipeline runner reads ALB state only. This avoids competing controllers and custom traffic orchestration. Tradeoff: Terraform runtime drift suppression must be carefully scoped and verified; TG roles rotate. Validate two successive deployments and a subsequent Terraform apply before adoption.
