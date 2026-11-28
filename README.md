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

## 🚀 Download

> **Windows 10 / 11 (x64)** — Standalone `.exe` installer. No internet connection required after install.

Head to the [**Releases page**](https://github.com/Srinjoy-uWu/TickFlow/releases) to download the latest version.

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | [Electron](https://www.electronjs.org/) 33 |
| Frontend | [React](https://react.dev/) 18 + [TypeScript](https://www.typescriptlang.org/) |
| Build | [electron-vite](https://electron-vite.org/) + [Vite](https://vitejs.dev/) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| Database | [SQLite](https://www.sqlite.org/) via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) |
| ORM | [Drizzle ORM](https://orm.drizzle.team/) |
| State | [Zustand](https://zustand-demo.pmnd.rs/) |
| NLP | [chrono-node](https://github.com/wanasit/chrono) |
| Installer | [electron-builder](https://www.electron.build/) (NSIS) |

---

## 🛠️ Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) v20 or higher
- [pnpm](https://pnpm.io/) v9 or higher (`npm install -g pnpm`)
- [Git](https://git-scm.com/)

### Getting Started

```bash
# Clone the repository
git clone https://github.com/Srinjoy-uWu/TickFlow.git
cd TickFlow

# Install dependencies
pnpm install

# Start the development server
pnpm dev
```

### Build a Windows Installer

```bash
# Build the production installer (.exe)
pnpm build:win

# The installer will be output to: release/TickFlow-Windows-x.x.x-Setup.exe
```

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
