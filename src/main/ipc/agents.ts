import { ipcMain } from 'electron'
import { getDB } from '../db/schema'

export function registerAgentHandlers() {
  ipcMain.handle('agent:create', (_event, data: {name: string, systemPrompt: string, model: string, temperature: number, top_p: number}) => {
    const db = getDB()
    const id = `agent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const stmt = db.prepare(`
      INSERT INTO agents (id, name, system_prompt, model, temperature, top_p)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    stmt.run(id, data.name, data.systemPrompt, data.model, data.temperature, data.top_p)
    return { success: true, id }
  })

  ipcMain.handle('agent:getAll', () => {
    const db = getDB()
    const agents = db.prepare('SELECT * FROM agents ORDER BY updated_at DESC').all()
    return { success: true, agents }
  })

  ipcMain.handle('agent:getById', (_event, id: string) => {
    const db = getDB()
    const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(id)
    if (!agent) return { success: false, agent: null }
    return { success: true, agent }
  })

  ipcMain.handle('agent:update', (_event, id: string, data: Partial<{name: string, systemPrompt: string, model: string, temperature: number, top_p: number}>) => {
    const db = getDB()
    const fields: string[] = []
    const values: unknown[] = []

    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name) }
    if (data.systemPrompt !== undefined) { fields.push('system_prompt = ?'); values.push(data.systemPrompt) }
    if (data.model !== undefined) { fields.push('model = ?'); values.push(data.model) }
    if (data.temperature !== undefined) { fields.push('temperature = ?'); values.push(data.temperature) }
    if (data.top_p !== undefined) { fields.push('top_p = ?'); values.push(data.top_p) }

    fields.push("updated_at = datetime('now')")
    values.push(id)

    const stmt = db.prepare(`UPDATE agents SET ${fields.join(', ')} WHERE id = ?`)
    stmt.run(...values)
    return { success: true }
  })

  ipcMain.handle('agent:delete', (_event, id: string) => {
    const db = getDB()
    db.prepare('DELETE FROM agents WHERE id = ?').run(id)
    return { success: true }
  })
}
