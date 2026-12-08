# Changelog

All notable changes to TickFlow will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
TickFlow uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.8.0] - 2026-12-08

### Added
- **Production Hardening**: Single-instance app lock (`requestSingleInstanceLock`), Windows `AppUserModelId` for native notifications, and a React `ErrorBoundary` with one-click recovery
- **Persistent Widget Bounds & Opacity**: Floating widgets remember their screen position/size in SQLite (clamped to visible display) and support live opacity cycling (`100% / 85% / 70%`)
- **Upgraded Pomodoro Mini-Widget**: Link active focus sessions to a specific task directly from the mini-widget, with offline Web Audio completion chime and desktop notifications
- **Upgraded Desktop Tasks Widget**: Added `Next 7` tab alongside `Today` and `Inbox`, NLP quick-add parsing, priority flags, overdue date highlighting, and quick delete

## [0.7.0] - 2026-11-30

### Added
- **Floating Pomodoro Mini-Widget**: Compact always-on-top timer window (`280×126`) with Play/Pause, Reset, Focus/Break switch, and one-click launch from Pomodoro view or System Tray
- **Desktop Tasks Widget**: Glanceable Today/Inbox floating widget (`320×420`) with Pin-on-Top toggle, inline quick-add, and real-time sync with the main window
- **Right-Click Context Menu**: Quick task actions (Complete, Schedule Today/Tomorrow, Priority picker, Delete) directly from any task row
- **Undo Delete Toast**: Instant one-click Undo restoration when deleting a task

### Changed
- **Simplified Quick-Add Bar**: Calm single-surface `h-10` input bar with inline NLP token pills on the right and zero layout shift or nested boxes

## [0.6.0] - 2026-11-30

### Added
- **System Tray & Window Controls**: Minimize-to-tray on close toggle, Windows startup toggle (`launchOnStartup`), tray icon fallback to `icon.ico`, and dark `#191919` launch background to prevent white flash
- **Global & In-App Keyboard Shortcuts**: `Ctrl+K` / `Ctrl+/` (search), `Ctrl+Shift+P` (Pomodoro Focus), `Ctrl+,` (Settings), `Ctrl+1–4` (Inbox / Today / Tomorrow / Next 7 Days), plus a Keyboard Shortcuts reference card in Settings
- **Release Update Checker**: One-click **Check for Updates** in Settings querying GitHub Releases with semver comparison and direct download link

## [0.5.0] - 2026-11-29

### Added
- **Settings Panel**: Dedicated Settings view in the IconRail with Appearance, General & Defaults, Notifications & Sound, Data & Backup, and About sections
- **Custom Accent Themes**: 6 curated accent color presets (Blue, Indigo, Emerald, Amber, Rose, Teal) applied live via CSS custom properties and persisted across restarts
- **Startup & Notification Preferences**: Configurable default startup list, default view mode (List/Kanban/Timeline), reminder notifications, and completion/timer sound toggles
- **JSON & CSV Export**: One-click full SQLite database backup (`.json`) and spreadsheet-ready task export (`.csv`) via native Save dialog

## [0.4.2] - 2026-11-29

### Changed
- **Quick-add input bar**: Cleaner inline expander with focus border, clear (`×`) button, contextual NLP token chips, and helpful syntax tip on focus
- **Task rows**: Tighter TickTick-style two-line layout (title + inline tags/due date sub-row), subtle active press feedback, and smoother hover quick-actions
- **Task list & empty state**: Animated collapsible Completed section with chevron & count pill, plus a cleaner All-Clear empty state
- **Header & toolbar**: Refined typography, shadow-free view mode switcher, and integrated sort selector

## [0.4.1] - 2026-11-29

### Changed
- Replaced all glow/box-shadow hover effects with fluid spring-motion (`cubic-bezier(0.22, 1, 0.36, 1)`)
- Tactile lift (`translateY(-1px)`) + press (`scale(0.93)`) micro-interactions on icon and button elements
- Fluid border and background transitions on quick-add box and task rows
- Cleaner, shadow-free hairline dividers throughout the 4-column layout

## [0.4.0] - 2026-11-29

### Added
- Multi-LLM AI Planner (OpenAI, Anthropic Claude, Google Gemini)
- Daily and 7-day time-blocked Schedule Generator with Zod validation and one-click Calendar import
- Context-aware AI Chat assistant (reads live pending tasks & habits)
- Encrypted local API key storage using Electron safeStorage (Windows DPAPI)

## [0.3.2] - 2026-11-29

### Changed
- Redesigned desktop shell into TickTick's 4-column dark-mode layout (Icon Rail, Sidebar, Task List, Right Detail Panel)
- Set dark charcoal theme as default (with Light mode toggle in the Icon Rail)
- Added subtle empty-state watermark in Right Panel and hairline row dividers

## [0.3.1] - 2026-11-29

### Changed
- Moved Quick-Add bar to the top of the task list (TickTick-style) with hover/focus glow
- Added type-anywhere and click-blank-space auto-focus for Quick-Add
- Added tactile hover glow, scale micro-interactions, and slide-in Right Panel animation

## [0.3.0] - 2026-11-28

### Added
- Habit Tracker view with daily check-ins, target counts, streaks, and 7-day history dots
- Pomodoro Focus timer (Focus / Short Break / Long Break), task linking, and offline Web Audio ambient sounds
- Statistics & Analytics dashboard (KPI cards, 14-day completion & focus charts, 28-day heatmap)

## [0.2.0] - 2026-11-28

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
- Light / Dark theme toggle in Sidebar (persisted in `localStorage`)
- Task row hover quick-actions (Schedule Today, Cycle Priority, Delete), sorting toolbar, and drag-to-resize sidebar
- Kanban Board view (`@dnd-kit`) with drag-and-drop columns (To Do / In Progress / Done)
- Calendar view (`react-big-calendar`) with Month / Week / Day / Agenda modes
- Timeline view (14-day horizontal schedule grid)
- Tags sidebar section with live task counts and filtering
- Custom Smart Filters builder modal persisted to SQLite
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
