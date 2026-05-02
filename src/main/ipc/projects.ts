import { ipcMain } from 'electron'
import { getDB } from '../db/schema'

export function registerProjectHandlers() {
  ipcMain.handle('project:create', (_event, data: {name: string, rootPath: string, agentId: string | null}) => {
    const db = getDB()
    const id = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const stmt = db.prepare(`
      INSERT INTO projects (id, name, root_path, agent_id)
      VALUES (?, ?, ?, ?)
    `)
    stmt.run(id, data.name, data.rootPath, data.agentId)
    return { success: true, id }
  })

  ipcMain.handle('project:getAll', () => {
    const db = getDB()
    const projects = db.prepare(`
      SELECT p.*, a.name as agent_name
      FROM projects p
      LEFT JOIN agents a ON p.agent_id = a.id
      ORDER BY p.updated_at DESC
    `).all()
    return { success: true, projects }
  })

  ipcMain.handle('project:getById', (_event, id: string) => {
    const db = getDB()
    const project = db.prepare(`
      SELECT p.*, a.name as agent_name
      FROM projects p
      LEFT JOIN agents a ON p.agent_id = a.id
      WHERE p.id = ?
    `).get(id)
    if (!project) return { success: false, project: null }
    return { success: true, project }
  })

  ipcMain.handle('project:update', (_event, id: string, data: Partial<{name: string, rootPath: string, agentId: string | null}>) => {
    const db = getDB()
    const fields: string[] = []
    const values: unknown[] = []

    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name) }
    if (data.rootPath !== undefined) { fields.push('root_path = ?'); values.push(data.rootPath) }
    if (data.agentId !== undefined) { fields.push('agent_id = ?'); values.push(data.agentId) }

    fields.push("updated_at = datetime('now')")
    values.push(id)

    const stmt = db.prepare(`UPDATE projects SET ${fields.join(', ')} WHERE id = ?`)
    stmt.run(...values)
    return { success: true }
  })

  ipcMain.handle('project:delete', (_event, id: string) => {
    const db = getDB()
    db.prepare('DELETE FROM projects WHERE id = ?').run(id)
    return { success: true }
  })
}
