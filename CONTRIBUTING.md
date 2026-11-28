# Contributing to TickFlow

Thank you for your interest in contributing! TickFlow is a community-driven project and we welcome contributions of all kinds — bug fixes, new features, documentation, design suggestions, and more.

---

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [How to Contribute](#how-to-contribute)
- [Branch Naming](#branch-naming)
- [Commit Messages](#commit-messages)
- [Code Style](#code-style)
- [Pull Request Process](#pull-request-process)
- [Project Structure Guide](#project-structure-guide)

---

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you agree to uphold these standards. Please report any unacceptable behaviour to the maintainers.

---

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/tickflow.git
   cd tickflow
   ```
3. **Install dependencies:**
   ```bash
   pnpm install
   ```
4. **Start the dev server:**
   ```bash
   pnpm dev
   ```
5. Create a new branch for your work (see [Branch Naming](#branch-naming))

---

## How to Contribute

### Reporting Bugs

Before submitting a bug report:
- Check if the issue already exists in [GitHub Issues](https://github.com/Srinjoy-uWu/TickFlow/issues)
- Use the **Bug Report** template when creating a new issue
- Include your OS version, app version, and steps to reproduce

### Suggesting Features

- Open a [GitHub Issue](https://github.com/Srinjoy-uWu/TickFlow/issues) using the **Feature Request** template
- Describe the feature clearly and explain why it would benefit the project
- Discuss the idea before spending time implementing it

### Picking Up an Issue

- Look for issues tagged `good first issue` or `help wanted`
- Comment on the issue to let others know you're working on it
- Ask questions in the issue thread if anything is unclear

---

## Branch Naming

Use descriptive, hyphenated branch names with a type prefix:

| Type | Prefix | Example |
|------|--------|---------|
| New feature | `feat/` | `feat/kanban-drag-drop` |
| Bug fix | `fix/` | `fix/task-recurrence-bug` |
| Documentation | `docs/` | `docs/setup-guide` |
| Refactoring | `refactor/` | `refactor/sidebar-component` |
| Tests | `test/` | `test/task-nlp-parser` |
| Chore / config | `chore/` | `chore/update-dependencies` |

---

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification.

**Format:**
```
<type>(scope): short description

Optional longer body explaining the why, not the what.

Closes #123
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Examples:**
```
feat(tasks): add natural language date parsing to quick-add bar
fix(habits): correct streak calculation when habit is skipped
docs(readme): add screenshots to the main readme
refactor(sidebar): extract list item into a reusable component
```

**Rules:**
- Use lowercase for the description
- Use present tense ("add feature" not "added feature")
- Keep the first line under 72 characters
- Reference relevant issues in the body or footer

---

## Code Style

We use ESLint and Prettier for consistent code formatting.

```bash
# Check for lint errors
pnpm lint

# Type-check
pnpm typecheck
```

**Key guidelines:**

- **TypeScript everywhere** — no `any` types unless absolutely necessary, with a comment explaining why
- **Named exports preferred** — `export function TaskItem()` over `export default`
- **Descriptive naming** — `taskDueDate` not `tdd`, `isCompleted` not `done`
- **Small, focused functions** — if a function does more than one thing, split it
- **Comment the why, not the what** — the code should speak for itself; comments explain reasoning
- **No magic numbers** — use named constants: `const MAX_PRIORITY_LEVEL = 4`
- **React components** — one component per file, file name matches the component name

**File naming conventions:**

| Type | Convention | Example |
|------|-----------|---------|
| React components | `PascalCase.tsx` | `TaskItem.tsx` |
| Hooks | `camelCase.ts` with `use` prefix | `useTasks.ts` |
| Utilities / lib | `camelCase.ts` | `dateParser.ts` |
| Stores | `camelCase.store.ts` | `tasks.store.ts` |
| IPC handlers | `camelCase.ipc.ts` | `tasks.ipc.ts` |
| Types | `camelCase.types.ts` | `task.types.ts` |

---

## Pull Request Process

1. Make sure your branch is up to date with `main`:
   ```bash
   git fetch origin
   git rebase origin/main
   ```
2. Run linting and type checks before pushing:
   ```bash
   pnpm lint && pnpm typecheck
   ```
3. Write a clear PR description using the template provided
4. Link any related issues using `Closes #issue-number`
5. Wait for a code review — typically within 2–3 days
6. Address any review comments and push updates to the same branch
7. Once approved, a maintainer will squash-merge your PR

**PR size:** Keep PRs focused. A PR that changes 500+ lines across many files is hard to review. If your feature is large, split it into smaller logical PRs.

---

## Project Structure Guide

If you're new to the codebase, here's where things live:

| What you want to change | Where to look |
|------------------------|---------------|
| Task CRUD logic | `electron/main/ipc/tasks.ipc.ts` |
| Database schema | `electron/main/db/schema.ts` |
| IPC bridge (what renderer can call) | `electron/preload/index.ts` |
| Task list UI | `src/components/tasks/TaskList.tsx` |
| Sidebar navigation | `src/components/layout/Sidebar.tsx` |
| Global app state | `src/stores/` |
| Shared custom hooks | `src/hooks/` |
| Design tokens / CSS variables | `src/styles/tokens.css` |
| NLP date parsing | `src/lib/dateParser.ts` |
| AI prompts & schemas | `src/lib/aiPrompts.ts` |

---

Thank you for contributing to TickFlow! 🌊
