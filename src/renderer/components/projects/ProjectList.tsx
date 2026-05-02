import { useEffect, useState } from 'react'
import { useAppStore } from '@/stores/appStore'

export function ProjectList() {
  const { projects, agents, selectedProject, loadProjects, loadAgents, selectProject, createProject, deleteProject, updateProject } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([loadProjects(), loadAgents()]).then(() => setLoading(false))
  }, [])

  async function handleCreate() {
    const folder = await window.api.file.openDialog()
    if (!folder.success || !folder.path) return
    const name = folder.path.split(/[/\\]/).pop() || 'Untitled'
    await createProject(name, folder.path)
    const updated = useAppStore.getState().projects
    const newProj = updated.find(p => p.rootPath === folder.path)
    if (newProj) selectProject(newProj.id)
  }

  async function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    await deleteProject(id)
  }

  async function handleAgentChange(projectId: string, agentId: string) {
    await updateProject(projectId, { agentId })
    setEditingProjectId(null)
  }

  if (loading) return <div className="p-4 text-sm text-zinc-500">Loading...</div>

  return (
    <div className="flex flex-col border-b border-zinc-800">
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Projects</span>
        <button onClick={handleCreate} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200" title="New project">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {projects.length === 0 ? (
          <p className="px-3 py-4 text-xs text-zinc-600">No projects yet</p>
        ) : (
          projects.map((p) => (
            <div key={p.id} className="border-b border-zinc-800/50 last:border-0">
              <div
                onClick={() => selectProject(p.id)}
                className={`flex cursor-pointer items-center justify-between px-3 py-2 text-sm ${selectedProject?.id === p.id ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}
              >
                <div className="truncate flex-1">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="truncate text-xs text-zinc-600">{p.agentName || 'No agent'}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingProjectId(editingProjectId === p.id ? null : p.id) }}
                    className="rounded p-1 text-zinc-600 hover:text-zinc-300"
                    title="Change agent"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                  </button>
                  <button onClick={(e) => handleDelete(p.id, e)} className="rounded p-1 text-zinc-600 hover:text-red-400">
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>
              {editingProjectId === p.id && (
                <div className="bg-zinc-900/80 px-3 py-2">
                  <label className="mb-1 block text-xs text-zinc-500">Assign Agent</label>
                  <select
                    value={p.agentId || ''}
                    onChange={(e) => handleAgentChange(p.id, e.target.value)}
                    className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 focus:border-zinc-500 focus:outline-none"
                  >
                    <option value="">None</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
