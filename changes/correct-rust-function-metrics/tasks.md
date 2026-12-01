# Tasks

先在当前源码恢复十个样本，再实施、核对来源与包消费，最后由非实施者复核交接。

## Readiness

- [x] 0.1 恢复活动 Decision 与行为 owner；在当前基线逐项区分十个样本的修复、保留和既有缺口。

## Implementation

- [x] 1.1 在 Rust 的 reader 与适用扩展中修复参数、函数身份、原始字符串和错误传播；保留短路处理、原始 oracle 与非 Rust 行为。
- [x] 1.2 增加针对反例的回归证明，按实际 diff 同步用户指南、scanner/来源偏差与 identity；核对 Case 映射。

## Verification

- [x] 2.1 核验十个样本、紧凑关联类型约束及随后函数、共享 GoLike/ND 回归；执行相关类型、lint、来源映射和适用的测试证据检查。
- [x] 2.2 通过现有构建/安装路径，验证实际 Node 消费者经公开 Check 得到修正指标；记录所测包和验证范围。
- [x] 2.3 非实施者据实际 diff 核对公开与内部说明、测试和保留行为。核对调查后继与治理材料，记录真实结果及未覆盖范围。
- [x] 2.4 区分 Rust 返回类型名 `interface` 与 Go 的匿名接口边界：验证 Rust 中当前函数及随后函数分别计量，并核对本次改动对应的公开包消费。

## 验收依据

- **历史对照：** [12 月 1 日调查](../../docs/investigations/261201-verify-rust-function-metrics.md)保留原十项、紧凑泛型约束的回归与修正，以及该轮单独核对的包。
- **追加验收：** Node 24.18.0 从本地安装包 `0.0.0-local.1baad2b174a0` 的公开入口核对 16 个 Rust 文件、27 个非阻断 Finding；其中 `first` 和 `next` 分别定位到第 2 和第 3 行。所测 tarball SHA-256 为 `ce24ae0e1ca5b250030342f61502cffdfc56fe769260f9f3142debb7cc0dc48b`。
- **私有指令：** 名称判定期间的指标指令归属由[分析管线测试](../../src/package-checks/function-metrics/analyzer/pipeline.test.ts)直接核验，不以公开包的 Finding 推断。
