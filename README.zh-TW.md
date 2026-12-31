<p align="center">
  <img src="https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/assets/logo.svg" width="140" alt="Agy-Squad 六邊形徽標，內含三個小隊節點與 SHA-256 菱形印章">
</p>

<h1 align="center">Agy-Squad</h1>

<p align="center"><strong>適用於 Google Antigravity 的多代理 /swarm 治理、審查指令與 SHA-256 稽核外掛</strong></p>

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

<p align="center"><a href="README.md">English</a> &middot; <a href="README.zh-CN.md">简体中文</a> &middot; <strong>繁體中文</strong> &middot; <a href="https://paragon-ux.github.io/Agy-Squad/">文件</a> &middot; <a href="CHANGELOG.md">更新日誌</a></p>

**Agy-Squad** 協調 Google Antigravity 中的 `/swarm` 團隊與子代理審查組，並內建三條開箱即用的審查指令（`/pr-review`、`/full-review`、`/day-one-review`）。每次執行都會提前規劃互不重疊的檔案範圍，將各工作節點的發現寫入本機報告，並在交付前獨立驗證工作節點對話紀錄與 SHA-256 檔案雜湊。

| 端對端提速 | 助手 LLM 輪次 | 總對話紀錄大小 | 父對話訊息流量 |
| :---: | :---: | :---: | :---: |
| **快 `3.49x`**<br><sub>`6m 30s` 對比 `22m 41s`（對比 `/teamwork`）</sub> | **`-84.6%`**<br><sub>`49` 對比 `319` 輪 &middot; `4` 對比 `9` 個工作階段</sub> | **`-58.0%`**<br><sub>`336.8 KB` 對比 `801.8 KB` &middot; `6/6` 召回</sub> | **`-91.1%`**<br><sub>`1.6 KB` 對比 `18.3 KB` &middot; SHA-256 稽核</sub> |

## 輸入指令與輸出結果

| 在 Antigravity 對話中輸入 | 獲得結果 |
| :--- | :--- |
| `/swarm Use swarm-governance to split backend and frontend changes` | 互不重疊的檔案範圍、各工作節點本機報告、簡短（`<= 500 B`）的回報摘要、獨立的對話紀錄與 SHA-256 稽核，以及一份彙整交付成果（[swarm-governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/)）。 |
| `/pr-review` | 涵蓋 11 個程式碼與資安類別的分支或 PR 審查，每筆發現對應一列摘要表，並給出最終合併結論（[/pr-review](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/)）。 |
| `/full-review Decide whether to split src/auth into token and session modules` | 附帶引用的子系統稽核、日誌診斷或架構權衡決策（[/full-review](https://paragon-ux.github.io/Agy-Squad/skills/full-review/)）。 |
| `/day-one-review single-round` | 首次使用者視角的安裝與發布就緒稽核（`single-round` 為唯讀模式；`multi-round` 會修改已確認的缺陷，執行前請先提交變更）（[/day-one-review](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/)）。 |

Agy-Squad 啟動時採用安全預設設定（支援無人值守的 `agy -p` 執行），並將報告寫入 `scratch/agy-squad/`（請將 `scratch/` 加入 `.gitignore`）。只有在可寫工作節點發生檔案範圍重疊、破壞性意圖不明確，或你要求自訂團隊計畫時，它才會主動發問。

當其他工具更適合時，直接選用更輕量的做法：6 至 8 個檔案以內的小幅修改使用 `/boost`；需要單一協調者連貫開發加輕量審查時使用 [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator)（`/orchestrate`）；1 至 3 次查詢使用原生 `research` 子代理；腳本化批次作業使用 `run_workflow`。

## 快速開始

支援 Linux、macOS 與 Windows，需安裝 Node.js 22+ 與 Google Antigravity（`agy` CLI 或 Desktop IDE），零執行期 npm 相依套件。

```bash
# 安裝外掛與 agy-squad CLI 入口
npx --package=agy-squad agy-squad setup

# 檢查安裝狀態與 PATH 設定
npx --package=agy-squad agy-squad status
```

執行 `setup` 會註冊外掛、四條指令與 `agy-squad` 終端機捷徑，不安裝任何 Hook，也不會為日常對話或子工作節點增加任何閒置工具定義。安裝完成後請重新載入 Antigravity Desktop IDE（或啟動新的 `agy` 工作階段）；關於 `PATH` 設定、本機 Git 原始碼簽出與相容性細節，請參閱 [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/)。

<details>
<summary><strong>setup 會在本機修改哪些內容</strong></summary>

- 將外掛連結或複製到 `~/.gemini/config/plugins/agy-squad`，內含四項技能與外掛範圍的 `mcp_config.json`（不會為日常對話或子工作節點增加閒置工具定義）。
- 在 `~/.gemini/antigravity/bin/agy-squad` 建立終端機捷徑，且不新增任何 Hook（`0` 個 Hook）。
- 清除 `~/.gemini/config/mcp_config.json` 中重複的全域 `agy-squad` 項目，並僅在外掛原本處於停用狀態時更新 `~/.gemini/config/config.json`，編輯任一檔案前皆會先寫出 `*.agy-squad.bak` 備份檔。

</details>

### 停用與移除

```bash
# 暫不移除，僅停用外掛
agy plugin disable agy-squad

# 移除外掛、MCP 註冊項目與 CLI 入口（加上 --restore-backups 可合併還原 *.agy-squad.bak 項目）
npx --package=agy-squad agy-squad uninstall
```

其他外掛、第三方 MCP 伺服器、儲存庫中的 `scratch/` 輸出、`.bak` 備份檔及手動設定的 `PATH` 項目皆維持原狀。移除後請重新載入 Antigravity Desktop IDE（或啟動新的 `agy` 工作階段）。

## 角色分離如何避免 `/swarm` 浪費

你的主對話擔任協調者，提前規劃明確的檔案範圍與本機報告路徑，並依主機模型清單驗證可選的按角色模型設定（`/swarm` 使用精確模型 ID，`subagent` 模式使用 `inherit`、`flash_lite`、`flash` 或 `pro`）：

- 團隊支援三種協作方式：`flat`（協調者直接彙整發現）、`layered`（由執行組長先行彙整再收尾）或 `mixed`（兩者並行）。
- 受稽核的執行需要兩份獨立簽核：執行組長（`layered`）或協調者（`flat`）負責程式碼審查並寫出 `Content Verdict`，獨立稽核員驗證工作節點對話紀錄與 SHA-256 雜湊並出具 `Integrity Verdict: CLEAN | INTEGRITY VIOLATION`（探索性研究可透過 `--no-integrity` 或 `--allow-unaudited` 選擇略過）。

| 角色 | 負責項目 | 為何獨立分離 |
| :--- | :--- | :--- |
| **協調者（Coordinator）**（主對話） | 規劃、Swarm UI Overview（`swarm/plan.json`）、啟動、`Content Verdict`（`flat`）、最終交付成果與收尾清理 | 保持主對話精簡，無須直接閱讀原始 diff 或冗長討論串。 |
| **專家（Specialist）** | 指派到的檔案、`specialist-<N>/report.md` 與簡短（`<= 500 B`）的回報摘要 | 防止重複讀取、寫入衝突與對話膨脹。 |
| **執行組長（Working Lead）**（`layered`） | 於 `lead/report.md` 撰寫 `Content Verdict`、去重與引用行號抽查 | 在專家完成後彙整發現（不將原始報告灌入主對話），且絕不稽核自身軌跡。 |
| **完整性稽核員（Integrity Auditor）**（`audit-<id>`） | 出具 `Integrity Verdict: CLEAN \| INTEGRITY VIOLATION` 與已驗證的 SHA-256 雜湊 | 驗證工作節點對話紀錄（JSONL 或 `agy-context transcript`）與 SHA-256 雜湊，確保引用連結沒有遺漏。 |
| **審查負責人 / 實作者（Review Lead / Implementer）** | 最終合併建議與獨立修復提交 | 審查負責人僅於 `CLEAN` 後簽核建議；實作者於獨立輪次修復已確認缺陷。 |

原生 `/swarm` 執行另會配置唯讀監控節點（`swarm_monitor`），每 3 分鐘檢查一次佈告欄是否停滯，且不修改檔案或結論。完整的 8 角色清單請見 [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/)。

![原生 Antigravity /swarm 與 Agy-Squad 角色及設定擴充對照](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/swarm-vs-agy-squad-roles.svg)

### 核心執行期機制

- 當唯讀隊友的檔案重疊率超過 25% 時，規劃器會發出警告，並預先掃描超過 750 行或 42 KiB 的範圍檔案，使任務簡報請求有界切片。並行寫入者與測試執行器會在隔離的 Git worktree 中運作，亦支援 monorepo 內的巢狀儲存庫。
- 唯讀審查使用唯讀子代理（`agy-squad-readonly`），停用檔案寫入、shell 指令與 MCP 工具；`agy-squad collect` 會將每位審查者的最終報告連同 SHA-256 雜湊直接儲存到磁碟，不經由對話轉貼摘要。
- 閒置工作節點會等待通知喚醒，而不是循環輪詢；遇到速率限制的工作節點可透過 `/swarm` 在執行中途切換模型，且不遺失歷史紀錄或既有變更。
- 在拆解清理前，`agy-squad` 會從隔離 worktree 搶救報告檔案，並標記遭遺漏的專家參考 URL（`--strict-citations`）。

## 與 `/teamwork` 的實測比較

在內含六類預設缺陷的雙域事件中繼測試範例上，兩組各進行一次同條件對照（`Gemini 4 Hydrogen (High)`，2026 年 11 月 15 日；Agy-Squad 組同時搭配 `Agy-Context-Saver 2.0.1`）：

![Agy-Squad 基準測試輪次節省與並行唯讀審查扇出](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/tier-1-quota-and-readonly.svg)

| 指標 | Antigravity `/teamwork` | Agy-Squad `/swarm` | 差異 |
| :--- | :---: | :---: | :---: |
| 實際耗時 | 22m 41s | 6m 30s | 快 3.49x |
| 助手 LLM 輪次 | 319 | 49 | 減少 84.6% |
| 端對端對話紀錄 | 801.8 KB | 336.8 KB | 縮減 58.0% |
| 父對話訊息流量 | 18,322 B | 1,629 B | 減少 91.1% 位元組 |
| 預設缺陷類別 | 6 / 6（16 項缺陷） | 6 / 6（21 項缺陷） | 類別召回率持平 |

Agy-Squad 僅需 4 個工作階段即完成，對照組則用了 9 個工作階段（子工作節點日誌 `183.6 KB` 對比 `773.7 KB`），且每份報告皆通過 SHA-256 雜湊與日誌驗證。相較之下，`/teamwork` 的稽核員核准了捏造的程式碼片段，直到父對話稍後才察覺。

早期實測結果（單一測試範例 `N=1`，使用預先劃定範圍的清單並搭配 `Agy-Context-Saver 2.0.1`；統計對象為對話紀錄位元組數，而非計費 token 數）僅具方向性參考價值。執行 `node benchmarks/teamwork-vs-squad/verify-benchmark.mjs` 可重跑離線檢查，或參閱 [Benchmarks vs. Antigravity Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) 檢視個別代理明細。

## 搭配 Agy-Context-Saver 使用

Agy-Squad 可搭配原生 Antigravity 獨立運作，也可結合選用的 [Agy-Context-Saver](https://paragon-ux.github.io/Agy-Context-Saver/)（建議 `3.0.0+`，可使用 Visual Context Pack 與 `2.3.0+` 對話紀錄工具）。

| 元件 | 為每個工作節點帶來的功能 |
| :--- | :--- |
| **[Core ACS](https://paragon-ux.github.io/Agy-Context-Saver/core-acs/)** + Visual Context Pack（`v3.0+`） | 阻擋 `/swarm` 輪詢計時器，經由 `RTK` 壓縮冗長的建置與測試日誌，限制直接讀取上限（`<= 800` 行 / `45 KiB`），封裝批次多檔程式碼讀取（`agy-context pack` 與 `read_many_files` 自動封裝），並保護 Hook、設定與資料庫檔案。 |
| **[ACS-Transcript](https://paragon-ux.github.io/Agy-Context-Saver/transcript/)** | 提供高速本機對話紀錄檢索，支援子對話隔離（`self-only`、`deny`、`allowlist`）、團隊遙測（`health --parent`）、精確步驟擷取、有界 `jq` 查詢與去識別化匯出。 |

舊版 `2.2.2` 仍可運作，但不支援 `analyze --jq` 與 Visual Context Pack，並維持 150 行的指令輸出日誌儲存上限。

![Agy-Squad、Antigravity、Core ACS 與 ACS-Transcript 架構圖](https://raw.githubusercontent.com/paragon-ux/Agy-Squad/main/docs/assets/architecture-overview.svg)

## 維護者元技能（原始碼簽出）

複製或 fork Agy-Squad 原始碼儲存庫後，亦會附帶兩項不包含於已發布 `npx` 套件中的維護者技能：[`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/)（離線 `diagnose.mjs` 連結/大小/SVG 檢查及多小隊自檢稽核）與 [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/)（針對原生 `/swarm`、`/teamwork`、`/boost`、子代理與工作流程的同條件對照基準測試）。

## 完整文件

完整文件請前往 [paragon-ux.github.io/Agy-Squad](https://paragon-ux.github.io/Agy-Squad/)：

| 分類 | 文件指南 |
| :--- | :--- |
| **安裝與基準測試** | [Overview](https://paragon-ux.github.io/Agy-Squad/) &middot; [Getting started](https://paragon-ux.github.io/Agy-Squad/getting-started/) &middot; [Features (Tiers 1 to 4)](https://paragon-ux.github.io/Agy-Squad/features/) &middot; [Benchmarks vs. Teamwork](https://paragon-ux.github.io/Agy-Squad/benchmarks/) |
| **編排與 CLI** | [Swarm governance](https://paragon-ux.github.io/Agy-Squad/skills/swarm-governance/) &middot; [Core workflows](https://paragon-ux.github.io/Agy-Squad/core-workflows/) &middot; [Roles and skill workflows](https://paragon-ux.github.io/Agy-Squad/roles-and-workflows/) &middot; [Concepts](https://paragon-ux.github.io/Agy-Squad/concepts/) &middot; [Manifest and CLI reference](https://paragon-ux.github.io/Agy-Squad/tools/) &middot; [Stopping agents](https://paragon-ux.github.io/Agy-Squad/stopping-agents/) |
| **審查與元技能** | [`/pr-review`](https://paragon-ux.github.io/Agy-Squad/skills/pr-review/) &middot; [`/full-review`](https://paragon-ux.github.io/Agy-Squad/skills/full-review/) &middot; [`/day-one-review`](https://paragon-ux.github.io/Agy-Squad/skills/day-one-review/) &middot; [`self-diagnosis`](https://paragon-ux.github.io/Agy-Squad/skills/self-diagnosis/) &middot; [`platform-fit`](https://paragon-ux.github.io/Agy-Squad/skills/platform-fit/) |

## 相關專案

可單獨運作亦可搭配使用的 Antigravity 外掛（`Agy-Squad` 專注於受治理的 `/swarm` 團隊、子代理審查組、開箱即用審查指令，以及 SHA-256 與對話紀錄稽核）：

- [Agy-Orchestrator](https://github.com/paragon-ux/Agy-Orchestrator)（[文件](https://paragon-ux.github.io/Agy-Orchestrator/)）：純技能外掛（`0` 個 Hook、`0` 個 MCP），透過 `/orchestrate` 提供單一協調者開發、即時瀏覽器驗證與獨立全新上下文審查。
- [Agy-Context-Saver](https://github.com/paragon-ux/Agy-Context-Saver)（[文件](https://paragon-ux.github.io/Agy-Context-Saver/)、[上下文節省實測](https://paragon-ux.github.io/Agy-Context-Saver/context-savings/)）：選用全域 Hook、RTK 壓縮、Visual Context Pack（`v3.0+`）與本機對話紀錄引擎，搭配方式如上所示。

## 授權條款

MIT License. Copyright (c) 2026 paragon-ux.
