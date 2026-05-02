import { useEffect, useState } from 'react'
import type { FileItem } from '@/types'
import { useAppStore } from '@/stores/appStore'

function FileTreeNode({ item, depth, onFileClick }: { item: FileItem; depth: number; onFileClick: (item: FileItem) => void }) {
  const [expanded, setExpanded] = useState(false)
  const [children, setChildren] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState(item.name)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const { currentPath, loadFileTree } = useAppStore()

  const handleExpand = async () => {
    if (!item.isDirectory) return
    if (children.length > 0) {
      setExpanded(!expanded)
      return
    }
    setLoading(true)
    const res = await window.api.file.listDirectory(item.path)
    if (res.success) {
      setChildren(res.items.filter(i => i.isDirectory))
      setExpanded(true)
    } else {
      alert(`Failed to read directory: ${res.error}`)
    }
    setLoading(false)
  }

  async function handleRename(newName: string) {
    if (!newName || newName === item.name) {
      setEditing(false)
      return
    }
    const parentDir = item.path.split('/').slice(0, -1).join('/')
    const newPath = parentDir ? `${parentDir}/${newName}` : newName
    const res = await window.api.file.renameFile(item.path, newPath)
    if (res.success) {
      setEditing(false)
      loadFileTree(currentPath)
    } else {
      alert(`Rename failed: ${res.error}`)
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete ${item.name}?`)) return
    const res = await window.api.file.deleteFile(item.path)
    if (res.success) {
      setContextMenu(null)
      loadFileTree(currentPath)
    } else {
      alert(`Delete failed: ${res.error}`)
    }
  }

  function handleContextMenu(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }

  useEffect(() => {
    const close = () => setContextMenu(null)
    if (contextMenu) {
      document.addEventListener('click', close)
      return () => document.removeEventListener('click', close)
    }
  }, [contextMenu])

  if (editing) {
    return (
      <div style={{ paddingLeft: `${depth * 12 + 8}px` }}>
        <input
          autoFocus
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          onBlur={() => handleRename(editName)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleRename(editName); if (e.key === 'Escape') { setEditing(false); setEditName(item.name) } }}
          className="w-full rounded border border-zinc-600 bg-zinc-800 px-1 py-0.5 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
        />
      </div>
    )
  }

  return (
    <div>
      <div
        onClick={() => item.isDirectory ? handleExpand() : onFileClick(item)}
        onContextMenu={handleContextMenu}
        className="flex cursor-pointer items-center gap-1.5 py-1 pr-2 text-xs hover:bg-zinc-800"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        <span className="flex h-4 w-4 items-center justify-center text-zinc-500">
          {item.isDirectory ? (
            expanded ? (
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            ) : (
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            )
          ) : (
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
          )}
        </span>
        <span className="truncate text-zinc-300">{item.name}</span>
        {loading && <span className="ml-auto text-zinc-600">...</span>}
      </div>
      {contextMenu && (
        <div
          className="fixed z-50 min-w-32 rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button onClick={() => { setEditing(true); setContextMenu(null) }} className="w-full px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800">Rename</button>
          <button onClick={handleDelete} className="w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-zinc-800">Delete</button>
        </div>
      )}
      {expanded && children.map((child) => (
        <FileTreeNode key={child.path} item={child} depth={depth + 1} onFileClick={onFileClick} />
      ))}
    </div>
  )
}

export function FileBrowser() {
  const { selectedProject, currentPath, loadFileTree, openFile, fileTree } = useAppStore()
  const [showNewMenu, setShowNewMenu] = useState(false)

  useEffect(() => {
    if (selectedProject) loadFileTree(selectedProject.rootPath)
  }, [selectedProject, loadFileTree])

  async function handleNewFile() {
    if (!currentPath) return
    const name = prompt('File name:')
    if (!name) return
    const normalizedPath = currentPath.replace(/\/+$/, '') + '/' + name
    const res = await window.api.file.createFile(normalizedPath)
    if (res.success) loadFileTree(currentPath)
    else alert(`Create file failed: ${res.error}`)
  }

  async function handleNewFolder() {
    if (!currentPath) return
    const name = prompt('Folder name:')
    if (!name) return
    const normalizedPath = currentPath.replace(/\/+$/, '') + '/' + name
    const res = await window.api.file.createDirectory(normalizedPath)
    if (res.success) loadFileTree(currentPath)
    else alert(`Create folder failed: ${res.error}`)
  }

  function handleFileClick(item: FileItem) {
    if (!item.isDirectory) openFile(item.path)
  }

  const folders = fileTree.filter(i => i.isDirectory)
  const files = fileTree.filter(i => !i.isDirectory)

  if (!selectedProject) return null

  return (
    <div className="flex h-full flex-col text-xs">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2">
        <span className="font-medium uppercase tracking-wider text-zinc-500">Files</span>
        <div className="relative">
          <button onClick={() => setShowNewMenu(!showNewMenu)} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          </button>
          {showNewMenu && (
            <div className="absolute right-0 top-full z-50 mt-1 w-32 rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl">
              <button onClick={() => { handleNewFile(); setShowNewMenu(false) }} className="w-full px-3 py-1.5 text-left text-zinc-300 hover:bg-zinc-800">New File</button>
              <button onClick={() => { handleNewFolder(); setShowNewMenu(false) }} className="w-full px-3 py-1.5 text-left text-zinc-300 hover:bg-zinc-800">New Folder</button>
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {folders.map((item) => (
          <FileTreeNode key={item.path} item={item} depth={0} onFileClick={handleFileClick} />
        ))}
        {files.map((item) => (
          <div
            key={item.path}
            onClick={() => handleFileClick(item)}
            onContextMenu={(e) => { e.preventDefault() }}
            className="flex cursor-pointer items-center gap-1.5 px-3 py-1 hover:bg-zinc-800"
          >
            <span className="flex h-4 w-4 items-center justify-center text-zinc-500">
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            </span>
            <span className="truncate text-zinc-300">{item.name}</span>
          </div>
        ))}
        {folders.length === 0 && files.length === 0 && (
          <p className="px-3 py-4 text-zinc-600">Empty directory</p>
        )}
      </div>
    </div>
  )
}
