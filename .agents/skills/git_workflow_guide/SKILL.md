---
name: git_workflow_guide
description: >-
  本專案的 Git Workflow 規範指南（雙主幹分支策略：main + develop）。
  當需要進行任何 Git 操作（開分支、切換分支、commit、發起 PR、合併分支、發版、hotfix 或處理 merge conflict）時，請先使用此技能。
---

# Git Workflow 規範指南（給 Antigravity 執行用）

本專案採用 **雙主幹分支策略（`main` + `develop`）**，所有日常開發與修復皆先整合至 `develop`，確認穩定後再統一由 `develop` 合併至 `main` 發布；僅有緊急線上異常（`hotfix/*`）例外直接對接 `main` 並同步回 `develop`。

## 1. 分支架構與使用時機

| 分支名稱 | 生命週期 | 分支來源 (Base) | 合併目標 (Target) | 用途與使用時機 |
| :--- | :--- | :--- | :--- | :--- |
| `main` | 永久 | — | — | 正式環境分支。永遠保持可部署、穩定狀態。嚴禁直接 push；僅接收來自 `develop` 或 `hotfix/*` 的 Pull Request (PR)。 |
| `develop` | 永久 | `main` | `main` | 主要整合分支。作為所有開發進度的匯流點，也是合併至 `main` 的最主要來源分支。日常開發完成的功能都會先合併至此進行整合測試。 |
| `feature/*` | 短期 | `develop` | `develop` | 新功能開發與重構（命名如 `feature/user-login`）。開發完成並通過測試後，PR 合併回 `develop` 並刪除。 |
| `fix/*` | 短期 | `develop` | `develop` | 一般 Bug 修復。修復開發中或非緊急問題（命名如 `fix/date-format`）。完成後 PR 合併回 `develop` 並刪除。 |
| `hotfix/*` | 極短 | `main` | `main` 與 `develop` | 緊急線上修復。正式環境發生嚴重異常時才使用（命名如 `hotfix/payment-crash`）。修復後必須優先合併回 `main` 觸發緊急部署，並同步合併回 `develop`，避免後續發版時蓋掉修復內容。 |

## 2. 標準操作流程 (SOP)

### A. 日常開發與一般修復（`feature/*` / `fix/*`）

1. **切換並更新 `develop`**：
   ```bash
   git checkout develop && git pull origin develop
   ```
2. **從 `develop` 開出工作分支**：
   ```bash
   git checkout -b feature/任務名稱
   ```
3. **小步提交 (Commit)**：完成一小段邏輯就 commit，遵循下方的 Conventional Commits 格式。
4. **推送並發起 PR 至 `develop`**：確認自動化檢查（Lint / Type Check / 測試）通過後，合併目標一律選擇 `develop`，合併後刪除該工作分支。

### B. 正式環境發版（`develop` → `main`）

1. 確認 `develop` 上的功能均已整合測試完畢、無未解衝突或測試失敗。
2. 由 `develop` 發起 PR 至 `main`。
3. 審核通過後合併至 `main`（建議保留清楚的合併紀錄或使用 Merge commit，避免破壞 `develop` 與 `main` 的共同歷史），必要時加上版本 Tag（例如 `v1.2.0`）。

### C. 緊急線上修復（`hotfix/*`）

1. **從 `main` 開出分支**：
   ```bash
   git checkout main && git pull origin main
   git checkout -b hotfix/異常名稱
   ```
2. **修復問題並 commit**。
3. **雙向同步**：
   - 先發起 PR 合併至 `main`（立即修復正式環境）。
   - 務必同步發起 PR 或 merge 回 `develop`，確保兩個主幹分支一致，並刪除該 `hotfix/*` 分支。

## 3. Commit 訊息規範 (Conventional Commits)

格式：`<type>: <簡短描述>`（必要時可在冒號前加上 scope，如 `feat(api): ...`）

- `feat`: 新增功能
- `fix`: 修復 Bug
- `refactor`: 重構（不影響既有功能與行為）
- `docs`: 文件更新
- `chore`: 建置流程、套件更新、設定調整等雜務
- `test`: 新增或修改測試

## 4. 自動化 Hook 與人工判斷分工

可透過程式確定性檢查的規則已拆出至 `PreToolUse` hook：
- 設定檔：[`.agents/hooks.json`](../../hooks.json)
- 檢查腳本：[`.agents/hooks/git_workflow_guard.py`](../../hooks/git_workflow_guard.py)

### 已由 Hook 自動攔截（`decision: "deny"`）
1. **禁止直接操作 `main`**：
   - 在 `main` 分支上執行 `write_to_file` / `replace_file_content` 修改 repo 內檔案。
   - 在 `main` 分支上執行 `git commit`。
   - 直接 `git push` 至 `main`（包含顯式指定 `main` / `refs/heads/main` / `HEAD:main`，或在 `main` 上隱式 push）。
2. **正確選擇 Base 分支**：
   - `git checkout -b` / `git switch -c` 開立 `feature/*`、`fix/*` 時，base 必須是 `develop`。
   - 開立 `hotfix/*` 時，base 必須是 `main`。
3. **Commit 訊息格式**：
   - `git commit -m` / `--message` 必須符合 Conventional Commits（`feat|fix|refactor|docs|chore|test`，可選 `(scope)` 與 `!`；亦允許 `git revert` 產生的 `Revert ...`）。
4. **PR 合併目標檢查**：
   - `gh pr create` 時，`feature/*`、`fix/*` 的 `--base` 必須是 `develop`。
   - `--base main` 的來源僅限 `develop` 或 `hotfix/*`。

### 仍保留由 Agent 依本 Skill 判斷執行
1. **分支類型選擇**：判斷任務屬於 `feature/*`、`fix/*` 或緊急 `hotfix/*`。
2. **`hotfix/*` 雙向同步**：`hotfix/*` 合併至 `main` 後，提醒並同步發起 PR 或 merge 回 `develop`。
3. **暫存未提交變更**：若切換分支時工作目錄有未完成的修改，使用 `git stash push -m "說明"` 妥善暫存，避免未完成的程式碼誤入其他分支。
4. **衝突處理**：遇到 merge conflict 時，不可盲目覆蓋，應檢視衝突區塊並保留符合商業邏輯的變更；若不確定取捨，先暫停並回報給使用者確認。
5. **自動化檢查與發版 Tag**：PR 合併前確認 Lint / Type Check / 測試通過，發版至 `main` 時視需要加上版本 Tag。

