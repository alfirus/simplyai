# AI Prompt Interface - SimplyAI

Cross-platform desktop app for managing AI agents, projects, and file operations using local LM Studio as the AI engine.

## Tech Stack

| Layer | Choice |
|-------|--------|
| Runtime | Electron |
| Frontend | React + TypeScript |
| UI | shadcn/ui + Radix + Tailwind |
| Editor | Monaco Editor |
| State | Zustand |
| Storage | Better-sqlite3 |
| Build | Vite + electron-builder |
| File watching | chokidar |

## SQLite Schema

```sql
agents       (id, name, system_prompt, model, temperature, top_p, created_at, updated_at)
projects     (id, name, root_path, agent_id, created_at, updated_at)
conversations(id, project_id, title, created_at, updated_at)
messages     (id, conversation_id, role, content, created_at)
settings     (key, value)
```

## Directory Structure

```
src/
├── main/                    # Electron main process
│   ├── index.ts             # App entry, window creation
│   ├── ipc/                 # IPC handlers
│   │   ├── fileManager.ts   # read/write/edit/delete files
│   │   ├── lmStudio.ts      # LM Studio API proxy
│   │   ├── agents.ts        # Agent CRUD
│   │   └── projects.ts      # Project CRUD
│   └── db/                  # SQLite layer
│       ├── schema.ts        # Database schema
│       └── repository.ts    # Data access layer
├── preload/
│   └── index.ts             # Secure API bridge (contextBridge)
├── renderer/                # React frontend
│   ├── components/          # UI components
│   │   ├── chat/            # Prompt interface
│   │   ├── fileBrowser/     # File explorer
│   │   ├── fileEditor/      # Monaco editor + tabs
│   │   ├── agents/          # Agent manager
│   │   └── projects/        # Project manager
│   ├── hooks/               # Custom React hooks
│   ├── stores/              # State (Zustand)
│   ├── types/               # Shared TypeScript types
│   ├── App.tsx
│   └── main.tsx
```

## Implementation Phases

### Phase 1: Project Scaffolding

- [x] Initialize Electron + Vite + React + TypeScript
- [x] Configure Tailwind + shadcn/ui
- [x] Set up Monaco Editor
- [x] Configure electron-builder for cross-platform builds
- [x] Set up SQLite with better-sqlite3

### Phase 2: Core Infrastructure

- [x] IPC layer: secure bridge between main and renderer
- [x] File manager IPC: `readFile`, `writeFile`, `editFile`, `deleteFile`, `listDirectory`
- [x] LM Studio client: streaming `/v1/chat/completions` proxy
- [x] SQLite schema: agents, projects, conversations, messages, settings tables
- [x] Data access layer with typed queries

### Phase 3: Shell Layout

- [x] App shell: sidebar (projects + file browser), main content area, status bar
- [x] LM Studio connection indicator
- [x] Settings panel
- [x] Theme support (dark/light)

### Phase 4: Agent Management

- [x] Agent CRUD UI (name, system prompt, model, temperature, top_p)
- [x] Agent list sidebar
- [x] Agent selection per project
- [x] Agent config persistence

### Phase 5: Project Management

- [x] Project CRUD UI (name, root folder, assigned agent)
- [x] Project list sidebar
- [x] Folder picker dialog
- [x] Project switching

### Phase 6: File Browser + Editor

- [x] File tree with icons, expand/collapse, context menu
- [x] Create/rename/delete files and folders (right-click context menu)
- [x] Monaco editor with language detection, syntax highlighting
- [x] File tabs (multiple open files, click-to-switch)
- [x] Save indicator, unsaved changes warning
- [x] Auto-save (2s debounce)

### Phase 7: AI Prompt Interface

- [x] Chat UI with message list (user/assistant roles)
- [x] Streaming response rendering
- [x] System prompt display in chat header
- [x] Conversation history per project
- [x] Copy/export conversations
- [x] File context injection (attach file content to prompt)
- [x] Model selector dropdown (fetches from LM Studio)
- [x] Conversation title editing

### Phase 8: Polish & Packaging

- [x] Error handling, loading states
- [x] Keyboard shortcuts (⌘⇧1/2/3, ⌘F search, ⌘W close, ⌘S save)
- [x] Search in files (⌘F)
- [x] Dark/light theme toggle
- [ ] App icons
- [x] Build for macOS (.dmg)
- [ ] Build for Windows (.exe), Linux (.AppImage)
