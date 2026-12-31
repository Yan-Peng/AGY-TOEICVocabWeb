# AGY-TOEICVocabWeb 專案指南

## 專案概述

TOEIC 單字卡學習 Web 應用，主要技術棧：
- **Frontend**: React 19, TypeScript 5.8, Vite 6
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **State / Storage**: Zustand 5, IndexedDB (`idb-keyval`)
- **E2E Testing**: Playwright
- **Code Quality**: ESLint 9 (`simple-import-sort`, `react-hooks`, `react-refresh`), Prettier 3

## 目錄結構

```text
src/
├── components/   # UI 元件（TopBar, CardFront, CardBack, EmptyState, InfoModal, Icons）
├── store/        # Zustand 狀態管理（useFlashcardsStore.ts）
├── types/        # TypeScript 型別定義（flashcard.ts）
├── utils/        # 工具函式（csvParser, imageHelper, storage, tts）
├── App.tsx       # 應用主元件
├── main.tsx      # 入口檔
└── index.css     # 全域樣式
e2e/              # Playwright E2E 測試（flashcards.spec.ts）
public/           # 靜態資源（含 default-vocab.csv）
.agents/
├── hooks.json    # PreToolUse hooks 設定
├── hooks/        # Hook 檢查腳本（git_workflow_guard.py）
└── skills/       # 專案技能（git_workflow_guide/SKILL.md）
.github/workflows/deploy.yml  # GitHub Pages 自動部署流程
```

## 常用指令

| 指令 | 說明 |
| :--- | :--- |
| `npm run dev` | 啟動 Vite 開發伺服器 |
| `npm run build` | 型別建置並打包（`tsc -b && vite build`） |
| `npm run preview` | 預覽建置結果 |
| `npm run typecheck` | TypeScript 型別檢查（`tsc --noEmit`） |
| `npm run lint` | 執行 ESLint 檢查 |
| `npm run lint:fix` | 自動修正 ESLint 問題 |
| `npm run format` | 執行 Prettier 格式化 |
| `npm run test:e2e` | 執行 Playwright E2E 測試 |
| `npm run test:e2e:ui` | 以 UI 模式執行 Playwright 測試 |

## 程式碼規範與驗證

- **Prettier**（`.prettierrc`）：`semi: true`、`singleQuote: true`、`tabWidth: 2`、`trailingComma: "es5"`、`printWidth: 100`。
- **ESLint**（`eslint.config.js`）：
  - `simple-import-sort/imports` 與 `simple-import-sort/exports` 為 `error`（import / export 必須依規則排序）。
  - 啟用 `react-hooks` 與 `react-refresh/only-export-components` 規則。
  - 與 Prettier 整合，格式錯誤會在 `npm run lint` 報錯。
- **修改程式碼後**：提交前建議依序確認 `npm run typecheck`、`npm run lint`、`npm run build` 通過（涉及 UI/互動變更時亦執行 `npm run test:e2e`）。

## 部署

- 由 `.github/workflows/deploy.yml` 透過 Node.js 22 部署至 GitHub Pages。
- CI 會執行 `npm install` → `npm run lint` → `npm run build` 並上傳 `./dist`。

## Git Workflow 與 Antigravity 自訂設定

執行任何 Git 操作前，請遵循 [`.agents/skills/git_workflow_guide/SKILL.md`](./.agents/skills/git_workflow_guide/SKILL.md)：
- 採用雙主幹分支策略（`main` + `develop`）：日常開發與修復從最新的 `develop` 開出 `feature/*` / `fix/*`，並透過 PR 合併回 `develop`；僅緊急線上異常從 `main` 開出 `hotfix/*` 並雙向同步回 `main` 與 `develop`。
- Commit 訊息遵循 Conventional Commits（`feat`, `fix`, `refactor`, `docs`, `chore`, `test`）。
- 確定性檢查已由 [`.agents/hooks.json`](./.agents/hooks.json) 與 [`.agents/hooks/git_workflow_guard.py`](./.agents/hooks/git_workflow_guard.py) 自動攔截（禁止直接操作 `main`、base 分支檢查、commit 格式檢查、PR target 檢查）。
