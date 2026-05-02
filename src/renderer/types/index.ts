export interface FileItem {
  name: string
  path: string
  isDirectory: boolean
  size: number
  modifiedAt: string
}

export interface Agent {
  id: string
  name: string
  systemPrompt: string
  model: string
  temperature: number
  top_p: number
  createdAt: string
  updatedAt: string
}

export interface Project {
  id: string
  name: string
  rootPath: string
  agentId: string | null
  agentName?: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: string
}

export interface Conversation {
  id: string
  projectId: string
  title: string
  createdAt: string
  updatedAt: string
}
