# SimplyAI

A cross-platform desktop application for managing AI agents, projects, and file operations using local LM Studio as the AI engine.

## Features

- **AI Chat Interface** — Streaming conversations with local LLMs via LM Studio
- **AI File Tools** — The AI can create, read, write, delete, and list files using function calling. Just ask it to "create test.md" or "write a Python script"
- **Agent Management** — Create and configure agents with custom system prompts, models, temperature, and top_p
- **Project Management** — Organize work with projects linked to local folders
- **File Browser** — Navigate, create, edit, and delete files directly within the app
- **Code Editor** — Monaco Editor with syntax highlighting for 30+ languages, multi-tab support, and auto-save
- **Conversation History** — Persistent conversations stored locally in SQLite
- **Cross-Platform** — Runs on Windows, macOS, and Linux

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Electron |
| Frontend | React 19 + TypeScript |
| UI | Tailwind CSS (dark theme) |
| Editor | Monaco Editor |
| State | Zustand |
| Storage | SQLite (better-sqlite3) |
| Build | Vite + electron-vite + electron-builder |

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [LM Studio](https://lmstudio.ai/) running locally (default: `http://localhost:1234`)

## Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd simplyai

# Install dependencies
npm install
```

## Development

```bash
# Start the development server
npm run dev

# Run TypeScript type checking
npm run typecheck
```

## Building

```bash
# Build production bundle
npm run build

# Package for your current platform
npm run package
```

Build outputs are placed in the `release/` directory:
- **macOS**: `.dmg`
- **Windows**: `.exe` (NSIS installer)
- **Linux**: `.AppImage` and `.deb`

## Project Structure

```
src/
├── main/                      # Electron main process
│   ├── index.ts               # App entry point
│   ├── db/
│   │   └── schema.ts          # SQLite schema and initialization
│   └── ipc/
│       ├── fileManager.ts     # File system operations (read/write/delete/list)
│       ├── lmStudio.ts        # LM Studio API proxy with streaming
│       ├── conversations.ts   # Conversation and message CRUD
│       ├── agents.ts          # Agent CRUD
│       └── projects.ts        # Project CRUD
├── preload/
│   └── index.ts               # Secure IPC bridge (contextBridge)
├── renderer/                  # React frontend
│   ├── components/
│   │   ├── chat/              # Chat interface with streaming
│   │   ├── fileBrowser/       # Recursive file tree
│   │   ├── fileEditor/        # Monaco code editor
│   │   ├── agents/            # Agent management UI
│   │   ├── projects/          # Project list UI
│   │   └── settings/          # App settings
│   ├── stores/
│   │   └── appStore.ts        # Zustand global state
│   ├── types/                 # TypeScript type definitions
│   ├── styles/
│   │   └── globals.css        # Tailwind CSS + theme variables
│   ├── App.tsx
│   └── main.tsx
```

## Data Storage

All data is stored locally on your device:

- **Database**: `~/.simplyai/simplyai.db` (SQLite)
- **Tables**: agents, projects, conversations, messages, settings

## LM Studio Integration

The app connects to LM Studio's OpenAI-compatible API at `/v1/chat/completions` with streaming support and function calling. The AI can use tools to:

- `create_file` — Create new files with content
- `read_file` — Read file contents
- `write_file` — Write/update files
- `delete_file` — Remove files or directories
- `list_files` — List directory contents

Configure the server URL in Settings (default: `http://localhost:1234`).

## License

MIT
