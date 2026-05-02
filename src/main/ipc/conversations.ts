import { ipcMain } from 'electron'
import { getDB } from '../db/schema'

export function registerConversationHandlers() {
  ipcMain.handle('conversation:create', (_event, data: { projectId: string, title: string }) => {
    const db = getDB()
    const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    db.prepare('INSERT INTO conversations (id, project_id, title) VALUES (?, ?, ?)').run(id, data.projectId, data.title)
    return { success: true, id }
  })

  ipcMain.handle('conversation:getByProject', (_event, projectId: string) => {
    const db = getDB()
    const convs = db.prepare('SELECT * FROM conversations WHERE project_id = ? ORDER BY updated_at DESC').all(projectId)
    return { success: true, conversations: convs }
  })

  ipcMain.handle('conversation:getById', (_event, id: string) => {
    const db = getDB()
    const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id)
    return { success: !!conv, conversation: conv || null }
  })

  ipcMain.handle('conversation:update', (_event, id: string, data: { title?: string }) => {
    const db = getDB()
    db.prepare("UPDATE conversations SET title = COALESCE(?, title), updated_at = datetime('now') WHERE id = ?").run(data.title, id)
    return { success: true }
  })

  ipcMain.handle('conversation:delete', (_event, id: string) => {
    const db = getDB()
    db.prepare('DELETE FROM conversations WHERE id = ?').run(id)
    return { success: true }
  })

  ipcMain.handle('message:add', (_event, data: { conversationId: string, role: string, content: string }) => {
    const db = getDB()
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    db.prepare('INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)').run(id, data.conversationId, data.role, data.content)
    db.prepare("UPDATE conversations SET updated_at = datetime('now') WHERE id = ?").run(data.conversationId)
    return { success: true, id }
  })

  ipcMain.handle('message:getByConversation', (_event, conversationId: string) => {
    const db = getDB()
    const msgs = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC').all(conversationId)
    return { success: true, messages: msgs }
  })

  ipcMain.handle('message:delete', (_event, id: string) => {
    const db = getDB()
    db.prepare('DELETE FROM messages WHERE id = ?').run(id)
    return { success: true }
  })
}
