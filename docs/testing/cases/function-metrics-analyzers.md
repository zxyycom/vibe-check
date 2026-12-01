# function-metrics-analyzers

## Case FM-ANALYZER-PORT-FACADE-001: Check-private port façade exposes only supplied-source Lizard analysis

Owner: `docs/development/scanner-dependencies.md#owner-local-adapters`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/port-facade.test.ts|Lizard port façade > provides case-insensitive suffix capability and supplied-source Lizard-domain analysis`
- `bun|src/package-checks/function-metrics/analyzer/port-facade.test.ts|Lizard port façade > matches source-order registry resolution for fast paths and explicit fallbacks`
- `bun|src/package-checks/function-metrics/analyzer/port-facade.test.ts|Lizard port façade > matches the fixed-tag selected-extension corpus across every reader fixture and semantic case`
- `bun|src/package-checks/function-metrics/analyzer/source-baseline-upgrade.test.ts|fixed 1.24.1 upgrade scenarios retain raw oracle separately from approved Rust/Kotlin deviations`
  Proves:

- The Check-private façade exposes the fixed 55-suffix, case-insensitive capability and analyzes only caller-supplied in-memory source into frozen Lizard-domain function facts; an unsupported suffix returns no analysis rather than a coerced empty result. It privately composes the selected `complextags` and `nd` processors, retaining each function's complete source-ordered `[token, line]` contributors and maximum nesting depth. Its 27-reader/56-entry source-order coverage differentially compares both façade APIs and fixture analysis with `get_reader_for`, including `R/r` canonical deduplication, mixed case, multi-dot and slash/backslash paths.
- 固定 1.24.1 的 14 项升级样例独立保存原始 oracle；Rust 真实 arm 贡献与 Kotlin 正文位置偏差只覆盖显式字段，其余字段逐项与原始来源一致。两项原始 TypeScript 缺陷 controls 保留来源的错误尾部归属与空值合并观察；产品期望独立覆盖真实边界和四项 ?? 的 CCN 5 / ND 4，不改写上游事实。
- Fixed-tag observations cover all 110 normal/edge/malformed reader fixtures and ten direct extension semantic cases, including contributor order/line, `else if`, ternary, first/subsequent logical operators, bracket/indent closure and per-function reset.
- ASCII fast-path hits and misses, plus Unicode prefix/suffix and folds, every JavaScript line terminator, no suffix and unknown suffix all observably agree with the registry result through the façade APIs.
- This Case does not prove Product admission, filesystem I/O, cancellation, Worker transport, `FunctionMetric` mapping, public export, or a replaceable analyzer interface.

## Case FM-ANALYZER-READERS-A-001: Fortran、Structured Text 与 Erlang reader 保持 Lizard 1.24 可观察语义

Owner: `docs/development/scanner-dependencies.md#owner-local-adapters`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/readers/fortran.test.ts|Fortran reader preserves every registered suffix, edge fixture, and fixed/free form metrics`
- `bun|src/package-checks/function-metrics/analyzer/readers/st.test.ts|Structured Text reader preserves fixtures and upstream function-block/function/action boundaries`
- `bun|src/package-checks/function-metrics/analyzer/readers/erlang.test.ts|Erlang reader preserves every suffix, comments, branches, guards, nested fun, and macro complexity`
  Proves:

- Fortran 的九个当前 suffix与 Structured Text 的 `st` 对 Lizard 1.24 normal/edge corpus 给出相同 function name、range、NLOC、CCN 与 parameter count；Fortran 同时保留 fixed/free form 边界。Erlang 的四个 suffix、comment、guard、case branch、nested `fun` 与 `?` macro 由当前 direct reader corpus 覆盖。
- Erlang reader-local lexer 直接翻译 Lizard MIT 与 Pygments 2.18.0 BSD-2-Clause 的覆盖范围，不引入 Python/Pygments runtime；已通过四个 fixed-tag suffix fixture、source/adversarial function-metrics observations、七条 Pygments 2.18 token-and-metrics rules 与 exact lexer probe。该 Case 仍不证明 package legal materials、Product integration 或 hard cut。

## Case FM-ANALYZER-EXTENSION-PROTOCOL-001: internal extension protocol keeps the Lizard 1.24 lifecycle closed

Owner: `docs/development/scanner-dependencies.md#owner-local-adapters`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|internal extensions preserve default processor order plus object/class ordering_index registration`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|internal extension hooks retain FUNCTION_INFO, set_args, cross_file_process, print_result, and silent order`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|ExtensionBase receives reader context and can decorate nesting before reader states consume a brace`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|only selected extension bodies resolve internally; all remaining bodies stay deferred`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|selected nesting-depth set_args retains Python positional and keyword argument semantics`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|Lizard static extension hooks resolve after instance lookup with a wordcount-style class`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|extension descriptor lookup gives subclass statics MRO priority and same-instance members priority`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|extension call lookup ignores instance-own __call__ while ordinary hooks use it`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|extension registration rejects non-Python-compatible ordering indexes`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|extension ordering accepts exact non-safe integers with Python list.insert clamping`
- `bun|src/package-checks/function-metrics/analyzer/extensions/extension-protocol.test.ts|invalid subclass static metadata shadows inherited instance metadata instead of falling back`

Proves:

- Core/internal extension protocol preserves default processor order, direct instance/class registration with Python-compatible ordering indexes, instance-then-static wordcount-style hook resolution, extension metadata and lifecycle hooks, and ExtensionBase context/state handoff. Descriptor/ordering fidelity additionally preserves subclass-static MRO priority before inherited instance metadata, same-instance-member priority, the source's special direct-call lookup that ignores an instance-own `__call__` while ordinary hooks use it, exact non-safe-integer `list.insert` clamping, invalid subclass static metadata shadowing rather than fallback, and selected ND `set_args` positional flags plus typed `help`/`type=int`/`dest`/`default` keywords.
- Only `complextags` and `nd` resolve through the analyzer-internal named registry; the other 18 explicitly named extension bodies remain deferred and fail closed when loaded. This Case does not prove selected-body reader fidelity, Product integration, or hard cut.

## Case FM-ANALYZER-MALFORMED-DIFFERENTIAL-001: source-order readers retain complete malformed-source observations

Owner: `docs/development/scanner-dependencies.md#owner-local-adapters`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/readers/malformed-source.test.ts|every source-order reader preserves Lizard 1.24 malformed-source whole-file observations`

Proves:

- 每个 Lizard 1.24 source-order reader 都有一个确定的、reader-state-targeted malformed/incomplete fixture；固定 exact-source oracle 与 TypeScript in-memory analyzer 对每项完整函数列表（含 NLOC、CCN、token、parameters、long name、顺序和 range）产生相同结果，或同为完整空列表。
- 该测试同时以 canonical mapping 锁定 27 个 reader identity、source order 和 55 个 case-insensitive suffix；它不把 malformed source 的语法有效性公开为 Product contract，也不代替 Worker protocol、cancellation 或 resource 边界测试。

## Case FM-ANALYZER-SOURCE-IDENTITY-001: translated port structure retains fixed Lizard 1.24 identities

Owner: `docs/development/scanner-dependencies.md#owner-local-adapters`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/source-identity.test.ts|fixed Lizard reader/shared source identities map to translated symbols or named host seams`

Proves:

- The root provenance inventory is the only machine-readable source/range/hash/SPDX→translated-target inventory and fail-closes all 46 translated source/range references and all 41 translated targets (including the extension-protocol and ND typed-host additional targets). The separate identity manifest supplies the 83 class identities and 841 named symbol/seam mappings which this AST test verifies at their TypeScript target or an explicitly named, narrow host seam.
- Source lifecycle class, field, and callback identities cannot silently disappear, and current `src` tests cannot read archived Change evidence. The manifest is static verification evidence only: it does not create a runtime registry, reflection surface, or Product plugin API.
- This Case does not prove oracle semantic parity, deferred extension-body implementation, or Product adapter integration.

## Case FM-RUST-FUNCTION-BOUNDARIES-001: Rust 函数归属、名称与行范围

Owner: `docs/checks/function-metrics.md#指标计量与函数边界`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust compact associated-type bindings preserve the current and following functions`
- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust reports only named function bodies at their fn lines`

Proves:

- trait 默认方法与包含函数指针的外层函数各自取得正文指标；名称保留 `计算`、`r#type` 的源码拼写，跨行声明的起点是 `fn` 行。
- 紧凑关联类型约束或名为 `interface` 的返回类型之后，当前函数与后续函数仍各有独立行范围。

## Case FM-RUST-PARAMETER-BOUNDARIES-001: Rust 参数分隔与类型内表达式

Owner: `docs/checks/function-metrics.md#指标计量与函数边界`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust compact associated-type bindings preserve the current and following functions`
- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust parameters count top-level separators without treating const comparisons as generics`

Proves:

- 泛型、元组和函数指针类型内的逗号不另起参数；签名含 const 比较或紧凑关联类型约束时，后续顶层参数仍计数。

## Case FM-RUST-CONTROL-FLOW-METRICS-001: Rust 控制流的 CCN 贡献与 ND

Owner: `docs/checks/function-metrics.md#指标计量与函数边界`
Entities:

- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust raw literals hide their contents without swallowing following control flow`
- `bun|src/package-checks/function-metrics/analyzer/rust-metrics.test.ts|Rust propagation contributes to CCN alone while short circuits retain nesting`

Proves:

- 原始字符串中的控制流文本不产生函数或贡献。结束后的 `if` 贡献 CCN 并增深；跨行字符串后的贡献位置、结束行和 NLOC 仍与源码一致。
- 三个错误传播 `?` 按原行贡献 CCN，ND 为 0。同一 `&&`、`||` 链有无外括号都贡献两次 CCN，但样例的 ND 分别为 1 和 2。
