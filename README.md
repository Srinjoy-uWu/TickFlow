<div align="center">
  <h1>🌊 TickFlow</h1>
  <p><strong>A free, open-source, local-first task manager for Windows — inspired by TickTick Premium.</strong></p>
  <p>No account. No subscription. No cloud required. Your data stays on your machine.</p>

  <p>
    <a href="https://github.com/Srinjoy-uWu/TickFlow/releases"><img src="https://img.shields.io/github/v/release/Srinjoy-uWu/TickFlow?style=flat-square&color=4772FA" alt="Latest Release" /></a>
    <a href="https://github.com/Srinjoy-uWu/TickFlow/blob/main/LICENSE"><img src="https://img.shields.io/github/license/Srinjoy-uWu/TickFlow?style=flat-square&color=34C759" alt="MIT License" /></a>
    <a href="https://github.com/Srinjoy-uWu/TickFlow/stargazers"><img src="https://img.shields.io/github/stars/Srinjoy-uWu/TickFlow?style=flat-square&color=FF9500" alt="Stars" /></a>
    <a href="https://github.com/Srinjoy-uWu/TickFlow/issues"><img src="https://img.shields.io/github/issues/Srinjoy-uWu/TickFlow?style=flat-square" alt="Open Issues" /></a>
    <a href="https://github.com/Srinjoy-uWu/TickFlow/pulls"><img src="https://img.shields.io/github/issues-pr/Srinjoy-uWu/TickFlow?style=flat-square" alt="Pull Requests" /></a>
  </p>

  <img src="docs/screenshots/app-preview.png" alt="TickFlow App Preview" width="800" />
</div>

---

## ✨ Features

TickFlow ships with everything locked behind TickTick's paywall — for free, forever.

| Feature | TickTick Premium | TickFlow |
|---------|-----------------|---------|
| Unlimited lists & tasks | ✅ (capped at 299/999) | ✅ **Truly unlimited** |
| Subtasks | ✅ | ✅ |
| Recurring tasks | ✅ | ✅ |
| Priority levels | ✅ 4 levels | ✅ 4 levels |
| Natural language add | ✅ | ✅ |
| Tags & smart filters | ✅ | ✅ |
| Calendar (day/week/month) | ✅ | ✅ |
| Timeline / Gantt view | ✅ Premium | ✅ |
| Kanban board | ✅ | ✅ |
| Habit tracker | ✅ | ✅ |
| Pomodoro timer | ✅ | ✅ |
| Ambient sounds | ✅ | ✅ |
| Statistics & analytics | ✅ Premium | ✅ |
| Themes & dark mode | ✅ | ✅ |
| Data export | ❌ | ✅ JSON / CSV |
| AI schedule planner | ⚠️ Limited | ✅ **OpenAI + Claude + Gemini** |
| AI chat assistant | ❌ | ✅ |
| Local-first (no account) | ❌ | ✅ |
| Open source | ❌ | ✅ |
| Cost | \$49.99 / year | **Free** |

---

## 🚀 Download & Install (Windows 10 / 11)

> **Windows 10 / 11 (x64)** — Standalone `.exe` installer. No account or internet connection required.

1. Download the latest `TickFlow_0.9.5_x64-setup.exe` from the [**Releases page**](https://github.com/Srinjoy-uWu/TickFlow/releases) (or build it yourself below).
2. Double-click the `.exe` installer, choose your install folder, and finish the setup wizard.
3. Launch **TickFlow** from your Desktop or Start Menu shortcut.
4. All your tasks, lists, and filters are stored locally at `%APPDATA%\TickFlow\tickflow.db` — upgrading to a newer `.exe` preserves your existing data.

---

## 📖 How to Use TickFlow

### Natural Language Quick-Add
Type naturally into the bottom quick-add bar (or press `Ctrl+Shift+N` anywhere on Windows):

```text
Buy groceries tomorrow at 6pm !high #errands ^Personal
```

- **Dates & Times:** `today`, `tomorrow`, `next Friday`, `Dec 14`, `at 6pm`, `9:30am`
- **Priority:** `!high` / `!1`, `!medium` / `!2`, `!low` / `!3`
- **Tags:** `#work`, `#errands`, `#finance`
- **List Routing:** `^Personal`, `^Work`

### Views & Shortcuts

| Shortcut / Control | Action |
|--------------------|--------|
| `Ctrl+N` | Focus Quick-Add bar |
| `Ctrl+Shift+N` | Global Quick-Add modal (works even when minimised) |
| `Ctrl+K` | Search tasks across all lists |
| `Enter` / `Shift+Enter` | Save task / Save & open Task Detail inspector |
| `Escape` | Close the Task Detail panel |
| **List \| Kanban \| Timeline** | Switch any list between List, drag-and-drop Kanban, and 14-day Timeline |
| **Calendar** (sidebar) | Full Month / Week / Day / Agenda calendar view |
| **Filters** (`+` in sidebar) | Create and save custom Smart Filters |
| **Sun / Moon** (bottom-left) | Toggle Light & Dark mode |

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | [Tauri v2](https://v2.tauri.app/) + [Rust](https://www.rust-lang.org/) |
| Frontend | [React](https://react.dev/) 18 + [TypeScript](https://www.typescriptlang.org/) |
| Build | [Vite](https://vitejs.dev/) + Cargo (`lto = "fat"`) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) (Aurora Glass) |
| Charts & Streaks | `d3-scale` (`bklit`-style) + Trophy UI badges |
| AI Chat | [@assistant-ui/react](https://www.assistant-ui.com/) |
| Database | [SQLite](https://www.sqlite.org/) via `rusqlite` (local-first) |
| Optional Sync | [Supabase](https://supabase.com/) (free-tier Postgres + Auth) |
| State | [Zustand](https://zustand-demo.pmnd.rs/) + TanStack Query |
| Installer | Tauri NSIS (`2.72 MiB`) |

---

## 🛠️ Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) v20 or higher
- [pnpm](https://pnpm.io/) v9 or higher (`npm install -g pnpm`)
- [Git](https://git-scm.com/)

### Getting Started (Run Locally)

```bash
# 1. Clone the repository
git clone https://github.com/Srinjoy-uWu/TickFlow.git
cd TickFlow

# 2. Install dependencies (uses hoisted nodeLinker in pnpm-workspace.yaml)
pnpm install

# 3. Start the app in development mode with hot reload
pnpm dev
```

### Build the Updated Windows Installer (`.exe`)

Whenever you pull new updates or finish a change, rebuild the standalone Windows installer with:

```bash
# 1. (Optional) Verify lint, types, and unit tests first
pnpm lint && pnpm typecheck && pnpm test

# 2. Build and package the NSIS .exe installer
pnpm build:win
```

The updated installer is generated at:
`release/TickFlow-Windows-<version>-Setup.exe` (for example, `release/TickFlow-Windows-0.2.0-Setup.exe`).

> **Note:** `pnpm-workspace.yaml` uses `nodeLinker: hoisted` and `electron-builder.json5` sets `signAndEditExecutable: false` so `better-sqlite3` and the NSIS `.exe` build cleanly on Windows 10/11 without needing elevated privileges or Windows Developer Mode.

### Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start the app in development mode with hot reload |
| `pnpm build` | Build all processes (main + preload + renderer) |
| `pnpm build:win` | Build and package as Windows `.exe` installer |
| `pnpm lint` | Lint all TypeScript/TSX files with ESLint |
| `pnpm typecheck` | Run TypeScript type checking |
| `pnpm test` | Run unit tests with Vitest |

---

## 📁 Project Structure

```
tickflow/
├── .github/                    # GitHub workflows, issue templates, PR template
│   ├── ISSUE_TEMPLATE/
│   └── workflows/
├── docs/                       # Documentation and screenshots
├── electron/
│   ├── main/                   # Electron main process
│   │   ├── ipc/                # IPC channel handlers (one file per domain)
│   │   └── db/                 # SQLite database layer
│   │       └── migrations/     # Schema migration files
│   └── preload/                # Context bridge (main ↔ renderer)
├── src/                        # React renderer process
│   ├── components/
│   │   ├── layout/             # App shell: Sidebar, MainPanel, RightPanel
│   │   ├── tasks/              # Task list, task item, quick-add
│   │   ├── kanban/             # Kanban board view
│   │   ├── calendar/           # Calendar & timeline views
│   │   ├── habits/             # Habit tracker
│   │   ├── pomodoro/           # Pomodoro timer
│   │   ├── stats/              # Statistics & analytics
│   │   ├── ai-planner/         # AI chat & schedule generation
│   │   ├── settings/           # Settings panel
│   │   └── ui/                 # Shared primitive components
│   ├── hooks/                  # Custom React hooks
│   ├── lib/                    # Utilities (NLP, recurrence, AI prompts)
│   ├── stores/                 # Zustand state stores
│   ├── styles/                 # Global CSS, design tokens
│   └── types/                  # Shared TypeScript types
├── resources/                  # App icon, tray icon, sounds
├── electron-builder.json5      # Installer configuration
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🤝 Contributing

TickFlow is built by the community, for the community. All contributions are welcome!

Please read [**CONTRIBUTING.md**](CONTRIBUTING.md) before submitting a pull request.

**Good first issues** are tagged with [`good first issue`](https://github.com/Srinjoy-uWu/TickFlow/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) — perfect for getting started.

---

## 📜 License

TickFlow is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.

You are free to use, modify, and distribute this software, including for commercial purposes.

---

## 🙏 Acknowledgements

- Inspired by [TickTick](https://ticktick.com/) — a great app that shouldn't cost \$50/year
- [Super Productivity](https://github.com/super-productivity/super-productivity) — for showing what open-source productivity tools can be
- All the amazing open-source libraries that make this possible
