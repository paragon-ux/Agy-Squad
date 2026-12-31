<p align="center">
  <img src="https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/assets/logo.svg" width="140" alt="Agy-Squad 六边形徽标，内含三个小队节点与 SHA-256 菱形印章">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>面向 Google Antigravity 的多智能体 /swarm 治理、审查命令与 SHA-256 审计插件</strong></p>

<p align="center">
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/CHANGELOG.md"><img src="https://img.shields.io/github/v/tag/paragon-ux/Agy-Squad?label=version&amp;sort=semver&amp;style=flat-square&amp;color=38BDF8&amp;labelColor=0F172A" alt="version"></a>
  <a href="https://www.npmjs.com/package/agy-squad"><img src="https://img.shields.io/npm/v/agy-squad?style=flat-square&amp;logo=npm&amp;logoColor=white&amp;color=CB3837&amp;labelColor=0F172A" alt="npm version"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/getting-started/"><img src="https://img.shields.io/badge/node-%3E%3D22-22C55E?style=flat-square&amp;logo=node.js&amp;logoColor=white&amp;labelColor=0F172A" alt="Node.js >= 22"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/package.json"><img src="https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&amp;labelColor=0F172A" alt="Runtime Dependencies: 0"></a>
  <a href="https://paragon-ux.github.io/Agy-Squad/getting-started/"><img src="https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20Windows-64748B?style=flat-square&amp;labelColor=0F172A" alt="Platforms: Linux, macOS, Windows"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&amp;labelColor=0F172A" alt="License: MIT"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/paragon-ux/Agy-Squad/ci.yml?branch=main&amp;label=CI&amp;style=flat-square&amp;labelColor=0F172A" alt="CI"></a>
  <a href="https://github.com/paragon-ux/Agy-Squad/actions/workflows/github-code-scanning/codeql"><img src="https://img.shields.io/github/actions/workflow/status/paragon-ux/Agy-Squad/github-code-scanning%2Fcodeql?branch=main&amp;label=CodeQL&amp;style=flat-square&amp;labelColor=0F172A" alt="CodeQL"></a>
</p>

<p align="center"><a href="README.md">English</a> &middot; <strong>简体中文</strong> &middot; <a href="README.zh-TW.md">繁體中文</a> &middot; <a href="https://paragon-ux.github.io/Agy-Squad/">文档</a> &middot; <a href="CHANGELOG.md">更新日志</a></p>

**Agy-Squad** 协调 Google Antigravity 中的 `/swarm` 团队与子智能体审查组，并自带三条开箱即用的审查命令（`/pr-review`、`/full-review`、`/day-one-review`）。每次运行都会提前划分互不重叠的文件范围，将各工作节点的发现写入本地报告，并在交付前独立核验工作节点会话记录与 SHA-256 文件哈希。

| 端到端提速 | 助手 LLM 轮次 | 总会话记录体积 | 父对话消息流量 |
| :---: | :---: | :---: | :---: |
| **提速 `3.49x`**<br><sub>`6m 30s` 对比 `22m 41s`（对比 `/teamwork`）</sub> | **`-84.6%`**<br><sub>`49` 对比 `319` 轮 &middot; `4` 对比 `9` 个会话</sub> | **`-58.0%`**<br><sub>`336.8 KB` 对比 `801.8 KB` &middot; `6/6` 召回</sub> | **`-91.1%`**<br><sub>`1.6 KB` 对比 `18.3 KB` &middot; SHA-256 审计</sub> |

## 输入命令与返回结果

| 在 Antigravity 对话中输入 | 获得结果 |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | 互不重叠的文件范围、各工作节点本地报告、简短（`<= 500 B`）的完成摘要、独立的会话记录与 SHA-256 审计，以及一份汇总交付成果（[swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/)）。 |
| `/pr-review` | 覆盖 11 个代码与安全类别的分支或 PR 审查，每条发现占一行表格，并给出最终合并结论（[/pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/)）。 |
| `/full-review Decide whether to split src/auth into token and session modules` | 附带引用的子系统审计、日志诊断或架构权衡决策（[/full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/)）。 |
| `/day-one-review single-round` | 首次使用者视角的安装与发布就绪审计（`single-round` 为只读模式；`multi-round` 会修复已确认的缺陷，请先提交变更）（[/day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)）。 |

Agy-Squad 启动时采用安全默认配置（支持无人值守的 `agy -p` 运行），并将报告写入 `scratch/agy-squad/`（请将 `scratch/` 加入 `.gitignore`）。只有在可写工作节点发生文件范围重叠、破坏性意图不明确，或你要求自定义团队方案时，它才会主动提问。

当其他工具更合适时，直接选用更轻量的方案：6 至 8 个文件以内的小修使用 `/boost`；需要单协调者连贯编码加轻量审查时使用 [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator)（`/orchestrate`）；1 至 3 次调研查询使用原生 `research` 子智能体；脚本化批量任务使用 `run_workflow`。

## 快速开始

在 Linux、macOS 和 Windows 上运行，需要 Node.js 22+ 与 Google Antigravity（`agy` CLI 或 Desktop IDE），零运行时 npm 依赖。

```bash
# 安装插件与 agy-squad CLI 入口
npx --package=agy-squad agy-squad setup

# 检查安装状态与 PATH 配置
npx --package=agy-squad agy-squad status
```

运行 `setup` 会注册插件、四条命令与 `agy-squad` 终端快捷入口，不安装任何 Hook，也不会向日常对话或子工作节点增加任何空闲工具定义。安装完成后请重新加载 Antigravity Desktop IDE（或启动新的 `agy` 会话）；关于 `PATH` 配置、本地 Git 源码检出与兼容性细节，请参阅 [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/)。

<details>
<summary><strong>setup 会在本机修改哪些内容</strong></summary>

- 将插件链接或复制到 `~/.gemini/config/plugins/agy-squad`，内含四项技能与插件作用域的 `mcp_config.json`（不向日常对话或子工作节点增加空闲工具定义）。
- 在 `~/.gemini/antigravity/bin/agy-squad` 安装终端快捷入口，且不添加任何 Hook（`0` 个 Hook）。
- 清理 `~/.gemini/config/mcp_config.json` 中重复的全局 `agy-squad` 条目，且仅在插件处于禁用状态时更新 `~/.gemini/config/config.json`，修改任一文件前都会先写出 `*.agy-squad.bak` 备份文件。

</details>

### 停用与卸载

```bash
# 暂不卸载，仅暂停启用
agy plugin disable agy-squad

# 移除插件、MCP 注册项与 CLI 入口（附加 --restore-backups 可合并还原 *.agy-squad.bak 条目）
npx --package=agy-squad agy-squad uninstall
```

其他插件、第三方 MCP 服务器、仓库内的 `scratch/` 输出、`.bak` 备份以及手动配置的 `PATH` 条目均保持不变。卸载后请重新加载 Antigravity Desktop IDE（或启动新的 `agy` 会话）。

## 角色分离如何消除 `/swarm` 浪费

你的主会话担任协调者，提前规划明确的文件范围与本地报告路径，并按宿主模型列表校验可选的按角色模型配置（`/swarm` 使用精确模型 ID，`subagent` 模式使用 `inherit`、`flash_lite`、`flash` 或 `pro`）：

- 团队支持三种协作方式：`flat`（协调者直接汇总发现）、`layered`（由执行组长先汇总再收尾）或 `mixed`（两者结合）。
- 受审计的运行需要两份独立签核：执行组长（`layered`）或协调者（`flat`）负责代码审查并给出 `Content Verdict`，独立审计员核验工作节点会话记录与 SHA-256 哈希并签发 `Integrity Verdict: CLEAN | INTEGRITY VIOLATION`（探索性调研可通过 `--no-integrity` 或 `--allow-unaudited` 选择跳过）。

| 角色 | 职责范围 | 分离原因 |
| :--- | :--- | :--- |
| **协调者（Coordinator）**（主对话） | 规划、Swarm UI Overview（`swarm/plan.json`）、启动、`Content Verdict`（`flat`）、最终交付成果与收尾清理 | 保持主会话精简，不必直接阅读原始 diff 或冗长线程。 |
| **专员（Specialist）** | 分配到的文件、`specialist-<N>/report.md` 及简短（`<= 500 B`）的完成摘要 | 避免重复读取、写入冲突和对话膨胀。 |
| **执行组长（Working Lead）**（`layered`） | 在 `lead/report.md` 中出具 `Content Verdict`、去重并抽查引用行号 | 在专员完成后汇总发现（不把原始报告塞进主对话），且绝不审计自身轨迹。 |
| **完整性审计员（Integrity Auditor）**（`audit-<id>`） | 出具 `Integrity Verdict: CLEAN \| INTEGRITY VIOLATION` 与已验证的 SHA-256 哈希 | 核验工作节点会话记录（JSONL 或 `agy-context transcript`）与 SHA-256 哈希，确保引用链接没有遗漏。 |
| **审查负责人 / 实现者（Review Lead / Implementer）** | 最终合并建议与独立修复提交 | 审查负责人仅在 `CLEAN` 后签核建议；实现者在单独轮次中修复已确认缺陷。 |

原生 `/swarm` 运行还会启用只读监控节点（`swarm_monitor`），每 3 分钟检查一次公告板是否停滞，但不会修改文件或结论。完整的 8 角色清单见 [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/)。

![原生 Antigravity /swarm 与 Agy-Squad 角色及配置增强对比](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/swarm-vs-agy-squad-roles.svg)

### 核心运行时机制

- 当只读队友的文件重叠率超过 25% 时，规划器会发出警告，并预先扫描超过 750 行或 42 KiB 的范围文件，让任务简报请求有界切片。并发写入者与测试运行器在隔离的 Git worktree 中执行，支持 monorepo 中的嵌套仓库。
- 只读审查使用只读子智能体（`agy-squad-readonly`），禁用文件写入、shell 命令和 MCP 工具；`agy-squad collect` 将每位审查者的最终报告连同 SHA-256 哈希直接保存到磁盘，无需通过对话中转摘要。
- 空闲工作节点会等待通知唤醒，而不是循环轮询；触发限流的工作节点可通过 `/swarm` 在运行中途切换模型，且不丢失历史记录或已有修改。
- 拆解清理前，`agy-squad` 会从隔离 worktree 中抢救报告文件，并标记遗漏的专员参考 URL（`--strict-citations`）。

## 与 `/teamwork` 的实测对比

在包含六类预埋缺陷的双域事件中继测试样例上，每组各跑一次同条件对照（`Gemini 4 Hydrogen (High)`，2026 年 11 月 15 日；Agy-Squad 组同时启用 `Agy-Context-Saver 2.0.1`）：

![Agy-Squad 基准测试轮次节省与并行只读审查扇出](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/tier-1-quota-and-readonly.svg)

| 指标 | Antigravity `/teamwork` | Agy-Squad `/swarm` | 差异 |
| :--- | :---: | :---: | :---: |
| 总耗时 | 22m 41s | 6m 30s | 提速 3.49x |
| 助手 LLM 轮次 | 319 | 49 | 减少 84.6% |
| 端到端会话记录 | 801.8 KB | 336.8 KB | 缩减 58.0% |
| 父对话消息流量 | 18,322 B | 1,629 B | 减少 91.1% 字节 |
| 预埋缺陷类别 | 6 / 6（16 项缺陷） | 6 / 6（21 项缺陷） | 类别召回率持平 |

Agy-Squad 仅用 4 个会话即完成任务，而对照组用了 9 个会话（子工作节点日志 `183.6 KB` 对比 `773.7 KB`），并对照 SHA-256 哈希与日志核验了每份报告。相比之下，`/teamwork` 的审计员放行了伪造的代码片段，直到父会话后续才发现问题。

早期实测数据（单个测试样例 `N=1`，使用预划定范围清单并搭配 `Agy-Context-Saver 2.0.1`；统计口径为会话记录字节数，而非计费 token 数）仅供方向性参考。运行 `node benchmarks/teamwork-vs-squad/verify-benchmark.mjs` 可复现离线校验，或在 [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) 查看各智能体明细。

## 搭配 Agy-Context-Saver 使用

Agy-Squad 可配合原生 Antigravity 独立运行，也可搭配可选的 [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/)（推荐 `3.0.0+`，可使用 Visual Context Pack 与 `2.3.0+` 会话记录工具）。

| 组件 | 为每个工作节点带来的能力 |
| :--- | :--- |
| **[Core ACS](https://paragon-ux.github.io/Agy-Context-Saver/core-acs/)** + Visual Context Pack（`v3.0+`） | 拦截 `/swarm` 轮询定时器，经由 `RTK` 压缩冗长的构建和测试日志，限制直接读取上限（`<= 800` 行 / `45 KiB`），打包批量多文件代码读取（`agy-context pack` 与 `read_many_files` 自动打包），并保护 Hook、配置和数据库文件。 |
| **[ACS-Transcript](https://paragon-ux.github.io/Agy-Context-Saver/transcript/)** | 提供高速本地会话记录检索，支持子对话访问隔离（`self-only`、`deny`、`allowlist`）、团队遥测（`health --parent`）、精确步骤提取、有界 `jq` 查询与脱敏导出。 |

旧版 `2.2.2` 仍可运行，但不支持 `analyze --jq` 与 Visual Context Pack，并保持 150 行的命令输出日志保存上限。

![Agy-Squad、Antigravity、Core ACS 与 ACS-Transcript 架构图](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/architecture-overview.svg)

## 维护者元技能（源码检出）

克隆或 fork Agy-Squad 源码仓库后，还会包含两项未随 `npx` 发布包分发的维护者技能：[`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/)（离线 `diagnose.mjs` 链接/体积/SVG 检查及多小队自检审计）与 [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/)（针对原生 `/swarm`、`/teamwork`、`/boost`、子智能体与工作流的同条件对照基准测试）。

## 完整文档

完整文档请访问 [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/)：

| 分类 | 文档指南 |
| :--- | :--- |
| **安装与基准测试** | [Overview](https://paragon-ux.github.io/Agy-Squad/) &middot; [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/) &middot; [Features (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/) &middot; [Benchmarks vs. Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) |
| **编排与 CLI** | [Swarm governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/) &middot; [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/) &middot; [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/) &middot; [Concepts](https://paragon-ux.github.io/Agy-Squad/concepts/) &middot; [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/) &middot; [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/) |
| **审查与元技能** | [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) &middot; [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/) &middot; [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/) &middot; [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) &middot; [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) |

## 相关项目

可独立使用也可组合搭配的 Antigravity 插件（`Agy-Squad` 专注于受治理的 `/swarm` 团队、子智能体审查组、开箱即用审查命令，以及 SHA-256 与会话记录审计）：

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator)（[文档](https://paragon-ux.github.io/Agy-Orchestrator/)）：纯技能插件（`0` 个 Hook、`0` 个 MCP），通过 `/orchestrate` 支持单协调者编码、实时浏览器验证与独立全新上下文审查。
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver)（[文档](https://paragon-ux.github.io/Agy-Context-Saver/)、[上下文节省实测](https://paragon-ux.github.io/Agy-Context-Saver/context-savings/)）：可选全局 Hook、RTK 压缩、Visual Context Pack（`v3.0+`）与本地会话记录引擎，搭配方式见上文。

## 许可证

MIT License. Copyright (c) 2026 paragon-ux.
