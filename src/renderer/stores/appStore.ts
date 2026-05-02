import { create } from 'zustand'
import type { Project, Agent, Conversation, Message, FileItem } from '@/types'

interface AppState {
  projects: Project[]
  agents: Agent[]
  conversations: Conversation[]
  messages: Message[]
  selectedProject: Project | null
  selectedConversation: Conversation | null
  selectedAgent: Agent | null
  fileTree: FileItem[]
  currentPath: string
  openFiles: { path: string; content: string; modified: boolean }[]
  activeFilePath: string | null
  lmUrl: string
  lmConnected: boolean
  lmModels: Array<{id: string, name?: string}>
  activeModel: string
  view: 'chat' | 'agents' | 'settings'
  theme: 'dark' | 'light'

  setView: (view: 'chat' | 'agents' | 'settings') => void
  loadProjects: () => Promise<void>
  loadAgents: () => Promise<void>
  selectProject: (id: string | null) => Promise<void>
  createProject: (name: string, rootPath: string) => Promise<void>
  updateProject: (id: string, data: Partial<{ name: string; rootPath: string; agentId: string | null }>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  createAgent: (data: { name: string; systemPrompt: string; model: string; temperature: number; top_p: number }) => Promise<void>
  updateAgent: (id: string, data: Partial<{ name: string; systemPrompt: string; model: string; temperature: number; top_p: number }>) => Promise<void>
  deleteAgent: (id: string) => Promise<void>
  loadConversations: (projectId: string) => Promise<void>
  createConversation: (projectId: string, title: string) => Promise<string>
  selectConversation: (id: string | null) => Promise<void>
  deleteConversation: (id: string) => Promise<void>
  addMessage: (conversationId: string, role: string, content: string) => Promise<void>
  loadFileTree: (dirPath: string) => Promise<void>
  readFile: (filePath: string) => Promise<string>
  writeFile: (filePath: string, content: string) => Promise<void>
  openFile: (path: string) => Promise<void>
  closeFile: (path: string) => void
  updateFileContent: (path: string, content: string) => void
  saveFile: (path: string) => Promise<void>
  setActiveFile: (path: string) => void
  setLMUrl: (url: string) => void
  checkLMConnection: () => Promise<void>
  loadLMModels: () => Promise<void>
  setActiveModel: (model: string) => void
  setTheme: (theme: 'dark' | 'light') => void
}

export const useAppStore = create<AppState>((set, get) => ({
  projects: [],
  agents: [],
  conversations: [],
  messages: [],
  selectedProject: null,
  selectedConversation: null,
  selectedAgent: null,
  fileTree: [],
  currentPath: '',
  openFiles: [],
  activeFilePath: null,
  lmUrl: 'http://localhost:1234',
  lmConnected: false,
  lmModels: [],
  activeModel: '',
  view: 'chat',
  theme: 'dark',

  setView: (view) => set({ view }),

  loadProjects: async () => {
    const res = await window.api.projects.getAll()
    if (res.success) set({ projects: res.projects })
  },

  loadAgents: async () => {
    const res = await window.api.agents.getAll()
    if (res.success) set({ agents: res.agents })
  },

  selectProject: async (id) => {
    if (!id) {
      set({ selectedProject: null, conversations: [], messages: [], selectedConversation: null, fileTree: [], currentPath: '' })
      return
    }
    const res = await window.api.projects.getById(id)
    if (res.success && res.project) {
      set({ selectedProject: res.project, currentPath: res.project.rootPath })
      get().loadConversations(id)
      get().loadFileTree(res.project.rootPath)
    }
  },

  createProject: async (name, rootPath) => {
    const res = await window.api.projects.create({ name, rootPath, agentId: null })
    if (res.success) await get().loadProjects()
  },

  updateProject: async (id, data) => {
    await window.api.projects.update(id, data)
    await get().loadProjects()
    if (get().selectedProject?.id === id) {
      const res = await window.api.projects.getById(id)
      if (res.success && res.project) {
        set({ selectedProject: res.project })
      }
    }
  },

  deleteProject: async (id) => {
    await window.api.projects.delete(id)
    if (get().selectedProject?.id === id) {
      set({ selectedProject: null, conversations: [], messages: [], selectedConversation: null })
    }
    await get().loadProjects()
  },

  createAgent: async (data) => {
    await window.api.agents.create(data)
    await get().loadAgents()
  },

  updateAgent: async (id, data) => {
    await window.api.agents.update(id, data)
    await get().loadAgents()
  },

  deleteAgent: async (id) => {
    await window.api.agents.delete(id)
    await get().loadAgents()
  },

  loadConversations: async (projectId) => {
    const res = await window.api.conversations.getByProject(projectId)
    if (res.success) set({ conversations: res.conversations })
  },

  createConversation: async (projectId, title) => {
    const res = await window.api.conversations.create({ projectId, title })
    if (res.success) {
      await get().loadConversations(projectId)
      return res.id
    }
    return ''
  },

  selectConversation: async (id) => {
    if (!id) {
      set({ selectedConversation: null, messages: [] })
      return
    }
    const res = await window.api.messages.getByConversation(id)
    if (res.success) {
      const convRes = await window.api.conversations.getById(id)
      set({ messages: res.messages, selectedConversation: convRes.success ? convRes.conversation : null })
    }
  },

  deleteConversation: async (id) => {
    await window.api.conversations.delete(id)
    if (get().selectedConversation?.id === id) {
      set({ selectedConversation: null, messages: [] })
    }
    const proj = get().selectedProject
    if (proj) await get().loadConversations(proj.id)
  },

  addMessage: async (conversationId, role, content) => {
    await window.api.messages.add({ conversationId, role, content })
    const res = await window.api.messages.getByConversation(conversationId)
    if (res.success) set({ messages: res.messages })
  },

  loadFileTree: async (dirPath) => {
    const res = await window.api.file.listDirectory(dirPath)
    if (res.success) set({ fileTree: res.items })
    else set({ fileTree: [], currentPath: dirPath })
  },

  readFile: async (filePath) => {
    const res = await window.api.file.readFile(filePath)
    return res.success ? res.content : ''
  },

  writeFile: async (filePath, content) => {
    const res = await window.api.file.writeFile(filePath, content)
    if (!res.success) throw new Error(res.error)
  },

  openFile: async (path) => {
    const { openFiles } = get()
    if (openFiles.find(f => f.path === path)) {
      set({ activeFilePath: path })
      return
    }
    const content = await get().readFile(path)
    set({ openFiles: [...openFiles, { path, content, modified: false }], activeFilePath: path })
  },

  closeFile: (path) => {
    const { openFiles, activeFilePath } = get()
    const newFiles = openFiles.filter(f => f.path !== path)
    set({
      openFiles: newFiles,
      activeFilePath: activeFilePath === path ? (newFiles[0]?.path || null) : activeFilePath
    })
  },

  updateFileContent: (path, content) => {
    const { openFiles } = get()
    set({
      openFiles: openFiles.map(f => f.path === path ? { ...f, content, modified: true } : f)
    })
  },

  saveFile: async (path) => {
    const { openFiles } = get()
    const file = openFiles.find(f => f.path === path)
    if (file) {
      const res = await window.api.file.writeFile(path, file.content)
      if (res.success) {
        set({ openFiles: openFiles.map(f => f.path === path ? { ...f, modified: false } : f) })
      }
    }
  },

  setLMUrl: (url) => set({ lmUrl: url }),

  checkLMConnection: async () => {
    const res = await window.api.lmStudio.checkConnection(get().lmUrl)
    set({ lmConnected: res.success })
    if (res.success) get().loadLMModels()
  },

  loadLMModels: async () => {
    const res = await window.api.lmStudio.listModels(get().lmUrl)
    if (res.success && res.models.length > 0) {
      set({ lmModels: res.models, activeModel: res.models[0].id })
    }
  },

  setActiveModel: (model) => set({ activeModel: model }),

  setActiveFile: (path) => set({ activeFilePath: path }),

  setTheme: (theme) => {
    set({ theme })
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }
}))
