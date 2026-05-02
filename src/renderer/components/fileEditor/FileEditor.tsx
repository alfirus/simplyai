import { useEffect, useRef, useState, useCallback } from 'react'
import Editor, { OnMount } from '@monaco-editor/react'
import { useAppStore } from '@/stores/appStore'

const LANG_MAP: Record<string, string> = {
  ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
  py: 'python', rs: 'rust', go: 'go', java: 'java', kt: 'kotlin',
  rb: 'ruby', php: 'php', cs: 'csharp', cpp: 'cpp', c: 'c', h: 'c',
  hs: 'haskell', swift: 'swift', m: 'objective-c',
  json: 'json', yaml: 'yaml', yml: 'yaml', toml: 'toml',
  xml: 'xml', html: 'html', css: 'css', scss: 'scss', less: 'less',
  md: 'markdown', sql: 'sql', sh: 'shell', bash: 'shell', zsh: 'shell',
  dockerfile: 'dockerfile', makefile: 'makefile', svg: 'xml'
}

function getLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || ''
  return LANG_MAP[ext] || 'plaintext'
}

export function FileTabs() {
  const { openFiles, activeFilePath, setActiveFile } = useAppStore()

  if (openFiles.length === 0) return null

  return (
    <div className="flex overflow-x-auto border-b border-zinc-800 bg-zinc-950">
      {openFiles.map((f) => {
        const name = f.path.split('/').pop() || f.path
        const isActive = f.path === activeFilePath
        return (
          <div
            key={f.path}
            onClick={() => setActiveFile?.(f.path)}
            className={`group flex cursor-pointer items-center gap-1.5 border-r border-zinc-800 px-3 py-1.5 text-xs ${isActive ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'}`}
          >
            {f.modified && <div className="h-1.5 w-1.5 rounded-full bg-yellow-500" />}
            <span>{name}</span>
            <button
              onClick={(e) => { e.stopPropagation(); useAppStore.getState().closeFile(f.path) }}
              className="ml-1 rounded p-0.5 opacity-0 hover:bg-zinc-700 group-hover:opacity-100"
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )
      })}
    </div>
  )
}

export function FileEditor() {
  const { openFiles, activeFilePath, updateFileContent, saveFile, closeFile } = useAppStore()
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const [saveTimer, setSaveTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  const activeFile = openFiles.find(f => f.path === activeFilePath)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        if (activeFilePath) saveFile(activeFilePath)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [activeFilePath, saveFile])

  const handleEditorDidMount: OnMount = (editor) => {
    editorRef.current = editor
  }

  const handleChange = useCallback((val: string | undefined) => {
    if (!val || !activeFilePath) return
    updateFileContent(activeFilePath, val)

    if (saveTimer) clearTimeout(saveTimer)
    const timer = setTimeout(() => {
      saveFile(activeFilePath)
      setSaveTimer(null)
    }, 2000)
    setSaveTimer(timer)
  }, [activeFilePath, updateFileContent, saveFile, saveTimer])

  if (!activeFile) return null

  const fileName = activeFile.path.split('/').pop() || activeFile.path

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3 py-1">
        <div className="flex items-center gap-2">
          {activeFile.modified && <div className="h-2 w-2 rounded-full bg-yellow-500" />}
          <span className="text-xs text-zinc-300">{fileName}</span>
          <span className="text-xs text-zinc-600">{activeFile.path}</span>
        </div>
        <div className="flex gap-1">
          {activeFile.modified && (
            <button onClick={() => saveFile(activeFile.path)} className="rounded px-2 py-0.5 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">
              Save (⌘S)
            </button>
          )}
          <button onClick={() => closeFile(activeFile.path)} className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          defaultLanguage={getLanguage(activeFile.path)}
          value={activeFile.content}
          onChange={handleChange}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            minimap: { enabled: true },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: true,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            bracketPairColorization: { enabled: true },
            renderWhitespace: 'selection'
          }}
        />
      </div>
    </div>
  )
}
