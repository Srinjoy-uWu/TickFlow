# Changelog

All notable changes to TickFlow will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
TickFlow uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Added
- Initial project scaffolding
- Three-panel TickTick-style layout (Sidebar / Main / Right Detail Panel)
- Custom frameless title bar with window controls
- SQLite database with Drizzle ORM
- Task CRUD via Electron IPC
- Smart Lists: Inbox, Today, Tomorrow, Next 7 Days, High Priority, Completed
- Quick-add bar with NLP parsing (chrono-node)
  - Date/time extraction: "tomorrow at 6pm", "next Friday"
  - Priority shorthand: !high, !medium, !low, !1, !2, !3
  - Tag parsing: #tagname
  - List routing: ^ListName
- Lists & Folders CRUD in SQLite and Sidebar (with colour picker and live task counts)
- Full Right Panel Task Detail inspector (title, due date/time, repeat, priority, list, tags, subtasks, description, delete)
- Global search (`Ctrl+K`) and Quick-Add modal (`Ctrl+Shift+N`)
- Light / Dark theme toggle in Sidebar
- Task completion with animated checkbox
- Due date badges (colour-coded: overdue / today / future)
- Priority flag display (red / amber / indigo)
- Tag pill display
- Light and dark theme tokens (CSS custom properties)
- System tray integration with context menu
- Global keyboard shortcut: Ctrl+Shift+N for quick-add
- GitHub Actions CI (lint, typecheck, test)
- GitHub Actions release workflow (builds Windows installer on tag push)
- Issue templates: Bug Report, Feature Request
- Pull Request template
- CONTRIBUTING.md, CODE_OF_CONDUCT.md, SECURITY.md
