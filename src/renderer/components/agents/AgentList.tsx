import { useState, useEffect } from 'react'
import { useAppStore } from '@/stores/appStore'

export function AgentList() {
  const { agents, selectedProject, loadAgents, createAgent, updateAgent, deleteAgent } = useAppStore()
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({ name: '', systemPrompt: '', model: '', temperature: 0.7, top_p: 1.0 })

  useEffect(() => {
    loadAgents().then(() => setLoading(false))
  }, [])

  async function handleCreate() {
    if (!formData.name.trim()) return
    await createAgent(formData)
    setFormData({ name: '', systemPrompt: '', model: '', temperature: 0.7, top_p: 1.0 })
    setShowForm(false)
  }

  function startEdit(agent: typeof agents[0]) {
    setEditingId(agent.id)
    setFormData({ name: agent.name, systemPrompt: agent.systemPrompt, model: agent.model, temperature: agent.temperature, top_p: agent.top_p })
    setShowForm(true)
  }

  async function handleSaveEdit() {
    if (!editingId || !formData.name.trim()) return
    await updateAgent(editingId, formData)
    setEditingId(null)
    setFormData({ name: '', systemPrompt: '', model: '', temperature: 0.7, top_p: 1.0 })
    setShowForm(false)
  }

  async function handleDelete(id: string) {
    await deleteAgent(id)
  }

  if (loading) return <div className="flex items-center justify-center p-8 text-zinc-500">Loading...</div>

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
        <h2 className="text-lg font-semibold text-zinc-100">Agents</h2>
        <button onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData({ name: '', systemPrompt: '', model: '', temperature: 0.7, top_p: 1.0 }) }} className="rounded-md bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200 hover:bg-zinc-700">
          {showForm ? 'Cancel' : 'New Agent'}
        </button>
      </div>

      {showForm && (
        <div className="border-b border-zinc-800 p-6">
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-zinc-400">Name</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none" placeholder="My Agent" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-zinc-400">Model</label>
              <input type="text" value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none" placeholder="llama-3.1-8b" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-zinc-400">System Prompt</label>
              <textarea value={formData.systemPrompt} onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })} rows={4} className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-zinc-500 focus:outline-none" placeholder="You are a helpful assistant..." />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="mb-1 block text-sm text-zinc-400">Temperature: {formData.temperature}</label>
                <input type="range" min="0" max="2" step="0.1" value={formData.temperature} onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })} className="w-full" />
              </div>
              <div className="flex-1">
                <label className="mb-1 block text-sm text-zinc-400">Top P: {formData.top_p}</label>
                <input type="range" min="0" max="1" step="0.05" value={formData.top_p} onChange={(e) => setFormData({ ...formData, top_p: parseFloat(e.target.value) })} className="w-full" />
              </div>
            </div>
            <button onClick={editingId ? handleSaveEdit : handleCreate} className="w-full rounded-md bg-zinc-100 px-3 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-200">
              {editingId ? 'Save Changes' : 'Create Agent'}
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4">
        {agents.length === 0 ? (
          <p className="text-center text-sm text-zinc-600">No agents created yet</p>
        ) : (
          <div className="grid gap-3">
            {agents.map((agent) => (
              <div key={agent.id} className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-zinc-100">{agent.name}</h3>
                    <p className="mt-1 text-xs text-zinc-500">{agent.model || 'No model selected'}</p>
                    {selectedProject && selectedProject.agentId === agent.id && (
                      <span className="mt-1 inline-block rounded bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">Active in project</span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => startEdit(agent)} className="rounded p-1 text-zinc-600 hover:text-zinc-300">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => handleDelete(agent.id)} className="rounded p-1 text-zinc-600 hover:text-red-400">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
                {agent.systemPrompt && (
                  <p className="mt-2 line-clamp-2 text-xs text-zinc-500">{agent.systemPrompt}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
