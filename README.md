# ECS 原生金丝雀发布设计

[在 GitHub Pages 打开交互总览](https://bytechill.github.io/ecs-native-canary-design/)

总览和详情图全部使用 HTML 与 CSS，支持移动端、键盘导航和打印。生命周期详情包含可操作的放量、审批和回滚演示。

| 详情页 | 讨论重点 |
| --- | --- |
| [架构变更](details/architecture.html) | 共享 ALB、路径规则和双目标组迁移 |
| [发布生命周期](details/lifecycle.html) | 两次暂停、人工审批、全量观察与回滚 |
| [流水线与控制点](details/pipeline.html) | 五个阶段、控制面时序和审批交接 |
| [职责分工](details/ownership.html) | Terraform、Runner、ECS 与审批人的边界 |
| [设计决策](details/decisions.html) | 设计取舍与 PoC 验收 |

在本地直接打开 `index.html` 即可，无需安装依赖。

## 实施细节与原始材料

- [业务仓库配置与多容器渲染](https://bytechill.github.io/ecs-native-canary-design/details/pipeline.html#repo-input) · [deployment.yaml](examples/deployment.yaml) · [task-definition.json](examples/task-definition.json)
- [共享 Runner](https://bytechill.github.io/ecs-native-canary-design/details/pipeline.html#runner) · [S3 制品与输出变量](https://bytechill.github.io/ecs-native-canary-design/details/pipeline.html#artifacts)
- [完整 RFC](docs/rfc/001-ecs-native-canary.md) · [流量权重归属决策](decisions/001-ecs-traffic-ownership.md) · [PoC 验收清单](REVIEW.md)
