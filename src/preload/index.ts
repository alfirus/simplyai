import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  file: {
    readFile: (path: string) => ipcRenderer.invoke('file:read', path),
    writeFile: (path: string, content: string) => ipcRenderer.invoke('file:write', path, content),
    deleteFile: (path: string) => ipcRenderer.invoke('file:delete', path),
    listDirectory: (path: string) => ipcRenderer.invoke('file:listDir', path),
    createDirectory: (path: string) => ipcRenderer.invoke('file:createDir', path),
    createFile: (path: string) => ipcRenderer.invoke('file:createFile', path),
    renameFile: (oldPath: string, newPath: string) => ipcRenderer.invoke('file:rename', oldPath, newPath),
    openDialog: () => ipcRenderer.invoke('file:openDialog')
  },
  lmStudio: {
    checkConnection: (baseUrl: string) => ipcRenderer.invoke('lmstudio:check', baseUrl),
    listModels: (baseUrl: string) => ipcRenderer.invoke('lmstudio:listModels', baseUrl),
    chat: (baseUrl: string, messages: Array<{role: string, content: string}>, model: string, options?: {temperature?: number, top_p?: number}) => {
      const id = Math.random().toString(36).slice(2)
      ipcRenderer.send('lmstudio:chat', id, baseUrl, messages, model, options)
      return id
    },
    chatWithTools: (baseUrl: string, messages: Array<{role: string, content?: string}>, model: string, projectRoot: string, options?: {temperature?: number, top_p?: number}) => {
      const id = Math.random().toString(36).slice(2)
      ipcRenderer.send('lmstudio:chat_with_tools', id, baseUrl, messages, model, projectRoot, options)
      return id
    },
    abortChat: (id: string) => ipcRenderer.send('lmstudio:abort', id),
    onChatChunk: (callback: (data: {id: string, chunk: string}) => void) => {
      ipcRenderer.on('lmstudio:chunk', (_e, data) => callback(data))
    },
    onChatEnd: (callback: (data: {id: string}) => void) => {
      ipcRenderer.on('lmstudio:end', (_e, data) => callback(data))
    },
    onChatError: (callback: (data: {id: string, error: string}) => void) => {
      ipcRenderer.on('lmstudio:error', (_e, data) => callback(data))
    },
    onToolStart: (callback: (data: {id: string}) => void) => {
      ipcRenderer.on('lmstudio:tool_start', (_e, data) => callback(data))
    },
    onToolCall: (callback: (data: {id: string, tool: string, args: Record<string, unknown>}) => void) => {
      ipcRenderer.on('lmstudio:tool_call', (_e, data) => callback(data))
    },
    onToolResult: (callback: (data: {id: string, tool: string, result: Record<string, unknown>}) => void) => {
      ipcRenderer.on('lmstudio:tool_result', (_e, data) => callback(data))
    }
  },
  conversations: {
    create: (data: { projectId: string, title: string }) => ipcRenderer.invoke('conversation:create', data),
    getByProject: (projectId: string) => ipcRenderer.invoke('conversation:getByProject', projectId),
    getById: (id: string) => ipcRenderer.invoke('conversation:getById', id),
    update: (id: string, data: { title?: string }) => ipcRenderer.invoke('conversation:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('conversation:delete', id)
  },
  messages: {
    add: (data: { conversationId: string, role: string, content: string }) => ipcRenderer.invoke('message:add', data),
    getByConversation: (conversationId: string) => ipcRenderer.invoke('message:getByConversation', conversationId),
    delete: (id: string) => ipcRenderer.invoke('message:delete', id)
  },
  agents: {
    create: (agent: {name: string, systemPrompt: string, model: string, temperature: number, top_p: number}) =>
      ipcRenderer.invoke('agent:create', agent),
    getAll: () => ipcRenderer.invoke('agent:getAll'),
    getById: (id: string) => ipcRenderer.invoke('agent:getById', id),
    update: (id: string, data: Partial<{name: string, systemPrompt: string, model: string, temperature: number, top_p: number}>) =>
      ipcRenderer.invoke('agent:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('agent:delete', id)
  },
  projects: {
    create: (project: {name: string, rootPath: string, agentId: string | null}) =>
      ipcRenderer.invoke('project:create', project),
    getAll: () => ipcRenderer.invoke('project:getAll'),
    getById: (id: string) => ipcRenderer.invoke('project:getById', id),
    update: (id: string, data: Partial<{name: string, rootPath: string, agentId: string | null}>) =>
      ipcRenderer.invoke('project:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('project:delete', id)
  }
})
