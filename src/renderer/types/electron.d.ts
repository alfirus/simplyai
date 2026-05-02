import { FileItem, Agent, Project, Message, Conversation } from '@/types'

interface FileAPI {
  readFile(path: string): Promise<{success: boolean, content: string, error?: string}>
  writeFile(path: string, content: string): Promise<{success: boolean, error?: string}>
  deleteFile(path: string): Promise<{success: boolean, error?: string}>
  listDirectory(path: string): Promise<{success: boolean, items: FileItem[], error?: string}>
  createDirectory(path: string): Promise<{success: boolean, error?: string}>
  createFile(path: string): Promise<{success: boolean, error?: string}>
  renameFile(oldPath: string, newPath: string): Promise<{success: boolean, error?: string}>
  openDialog(): Promise<{success: boolean, path: string | null}>
}

interface LMStudioAPI {
  checkConnection(baseUrl: string): Promise<{success: boolean, message: string}>
  listModels(baseUrl: string): Promise<{success: boolean, models: Array<{id: string, name?: string}>}>
  chat(baseUrl: string, messages: Array<{role: string, content: string}>, model: string, options?: {temperature?: number, top_p?: number}): string
  chatWithTools(baseUrl: string, messages: Array<{role: string, content?: string}>, model: string, projectRoot: string, options?: {temperature?: number, top_p?: number}): string
  abortChat(id: string): void
  onChatChunk(callback: (data: {id: string, chunk: string}) => void): void
  onChatEnd(callback: (data: {id: string}) => void): void
  onChatError(callback: (data: {id: string, error: string}) => void): void
  onToolStart(callback: (data: {id: string}) => void): void
  onToolCall(callback: (data: {id: string, tool: string, args: Record<string, unknown>}) => void): void
  onToolResult(callback: (data: {id: string, tool: string, result: Record<string, unknown>}) => void): void
}

interface AgentAPI {
  create(agent: {name: string, systemPrompt: string, model: string, temperature: number, top_p: number}): Promise<{success: boolean, id: string}>
  getAll(): Promise<{success: boolean, agents: Agent[]}>
  getById(id: string): Promise<{success: boolean, agent: Agent | null}>
  update(id: string, data: Partial<{name: string, systemPrompt: string, model: string, temperature: number, top_p: number}>): Promise<{success: boolean}>
  delete(id: string): Promise<{success: boolean}>
}

interface ProjectAPI {
  create(project: {name: string, rootPath: string, agentId: string | null}): Promise<{success: boolean, id: string}>
  getAll(): Promise<{success: boolean, projects: Project[]}>
  getById(id: string): Promise<{success: boolean, project: Project | null}>
  update(id: string, data: Partial<{name: string, rootPath: string, agentId: string | null}>): Promise<{success: boolean}>
  delete(id: string): Promise<{success: boolean}>
}

interface ConversationAPI {
  create(data: {projectId: string, title: string}): Promise<{success: boolean, id: string}>
  getByProject(projectId: string): Promise<{success: boolean, conversations: Conversation[]}>
  getById(id: string): Promise<{success: boolean, conversation: Conversation | null}>
  update(id: string, data: {title?: string}): Promise<{success: boolean}>
  delete(id: string): Promise<{success: boolean}>
}

interface MessageAPI {
  add(data: {conversationId: string, role: string, content: string}): Promise<{success: boolean, id: string}>
  getByConversation(conversationId: string): Promise<{success: boolean, messages: Message[]}>
  delete(id: string): Promise<{success: boolean}>
}

interface ElectronAPI {
  file: FileAPI
  lmStudio: LMStudioAPI
  conversations: ConversationAPI
  messages: MessageAPI
  agents: AgentAPI
  projects: ProjectAPI
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}

export {}
