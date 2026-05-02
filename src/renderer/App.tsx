import { useEffect, useState } from 'react'
import { useAppStore } from '@/stores/appStore'
import { ProjectList } from './components/projects/ProjectList'
import { AgentList } from './components/agents/AgentList'
import { FileBrowser } from './components/fileBrowser/FileBrowser'
import { ChatInterface } from './components/chat/ChatInterface'
import { SettingsPanel } from './components/settings/SettingsPanel'
import { FileTabs, FileEditor } from './components/fileEditor/FileEditor'

export default function App() {
  const { view, setView, loadProjects, loadAgents, selectedProject, openFiles, activeFilePath, closeFile, lmConnected, checkLMConnection, theme, setTheme } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    loadProjects()
    loadAgents()
    checkLMConnection()
    const interval = setInterval(checkLMConnection, 30000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey) {
        if (e.key === '1') { e.preventDefault(); setView('chat') }
        if (e.key === '2') { e.preventDefault(); setView('agents') }
        if (e.key === '3') { e.preventDefault(); setView('settings') }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'w' && activeFilePath) {
        e.preventDefault()
        closeFile(activeFilePath)
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'f' && selectedProject) {
        e.preventDefault()
        setShowSearch(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [activeFilePath, setView, closeFile, selectedProject])

  const activeFile = openFiles.find(f => f.path === activeFilePath)

  return (
    <div className={`flex h-screen w-screen overflow-hidden ${theme === 'dark' ? 'dark' : ''}`}>
      <aside className="flex w-64 flex-col border-r border-zinc-800 bg-zinc-950">
        <div className="flex h-12 items-center justify-between border-b border-zinc-800 px-4">
          <h1 className="text-sm font-semibold text-zinc-100">SimplyAI</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300" title="Toggle theme">
              {theme === 'dark' ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
              )}
            </button>
            <div className={`h-2 w-2 rounded-full ${lmConnected ? 'bg-green-500' : 'bg-red-500'}`} title={lmConnected ? 'Connected' : 'Disconnected'} />
          </div>
        </div>

        <ProjectList />

        {selectedProject && (
          <div className="flex-1 overflow-hidden border-b border-zinc-800">
            <FileBrowser />
          </div>
        )}

        <nav className="mt-auto border-t border-zinc-800 p-2">
          <button
            onClick={() => setView('chat')}
            className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm ${view === 'chat' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
              Chat
            </div>
            <span className="text-xs text-zinc-600">⌘⇧1</span>
          </button>
          <button
            onClick={() => setView('agents')}
            className={`mt-1 flex w-full items-center justify-between rounded-md px-3 py-2 text-sm ${view === 'agents' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              Agents
            </div>
            <span className="text-xs text-zinc-600">⌘⇧2</span>
          </button>
          <button
            onClick={() => setView('settings')}
            className={`mt-1 flex w-full items-center justify-between rounded-md px-3 py-2 text-sm ${view === 'settings' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
          >
            <div className="flex items-center gap-2">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Settings
            </div>
            <span className="text-xs text-zinc-600">⌘⇧3</span>
          </button>
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        {showSearch && selectedProject && <SearchPanel query={searchQuery} onQueryChange={setSearchQuery} onClose={() => setShowSearch(false)} />}
        {openFiles.length > 0 && <FileTabs />}
        {activeFile && (
          <div className="flex h-64 border-b border-zinc-800">
            <FileEditor />
          </div>
        )}

        <main className="flex-1 overflow-hidden">
          {view === 'chat' && <ChatInterface />}
          {view === 'agents' && <AgentList />}
          {view === 'settings' && <SettingsPanel />}
        </main>
      </div>
    </div>
  )
}

function SearchPanel({ query, onQueryChange, onClose }: { query: string; onQueryChange: (q: string) => void; onClose: () => void }) {
  const { selectedProject, fileTree } = useAppStore()
  const [results, setResults] = useState<{ path: string; line: number; text: string }[]>([])
  const [searching, setSearching] = useState(false)

  async function handleSearch(q: string) {
    onQueryChange(q)
    if (!q.trim() || !selectedProject) { setResults([]); return }
    setSearching(true)
    const files = fileTree.filter(f => !f.isDirectory)
    const found: { path: string; line: number; text: string }[] = []
    for (const f of files) {
      const res = await window.api.file.readFile(f.path)
      if (res.success) {
        const lines = res.content.split('\n')
        lines.forEach((line, i) => {
          if (line.toLowerCase().includes(q.toLowerCase())) {
            found.push({ path: f.path, line: i + 1, text: line.trim() })
          }
        })
      }
    }
    setResults(found.slice(0, 100))
    setSearching(false)
  }

  return (
    <div className="absolute inset-x-0 top-0 z-50 mx-auto mt-2 w-full max-w-2xl rounded-lg border border-zinc-800 bg-zinc-900 shadow-2xl">
      <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-2">
        <svg className="h-4 w-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        <input
          autoFocus
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search in project files..."
          className="flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none"
        />
        <button onClick={onClose} className="rounded p-1 text-zinc-500 hover:bg-zinc-800">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {searching && <p className="px-4 py-3 text-xs text-zinc-600">Searching...</p>}
        {!searching && results.length === 0 && query && <p className="px-4 py-3 text-xs text-zinc-600">No results</p>}
        {results.map((r, i) => (
          <button
            key={`${r.path}:${r.line}:${i}`}
            onClick={() => {
              useAppStore.getState().openFile(r.path)
              onClose()
            }}
            className="w-full px-4 py-2 text-left hover:bg-zinc-800"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">{r.path.split('/').pop()}</span>
              <span className="text-xs text-zinc-600">:{r.line}</span>
            </div>
            <p className="mt-0.5 truncate text-xs text-zinc-300">{r.text}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
