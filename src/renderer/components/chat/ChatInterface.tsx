import { useState, useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '@/stores/appStore'

interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
}

export function ChatInterface() {
  const { selectedProject, selectedConversation, conversations, messages, createConversation, addMessage, agents, lmUrl, lmConnected, updateProject, fileTree, lmModels, activeModel, setActiveModel, loadLMModels, loadFileTree } = useAppStore()
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [currentResponse, setCurrentResponse] = useState('')
  const [showAttach, setShowAttach] = useState(false)
  const [attachedContent, setAttachedContent] = useState('')
  const [attachedFile, setAttachedFile] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleInput, setTitleInput] = useState('')
  const [toolCalls, setToolCalls] = useState<Array<{tool: string, args: Record<string, unknown>, result?: Record<string, unknown>}>>([])
  const chatIdRef = useRef<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const streamRef = useRef('')

  useEffect(() => {
    loadLMModels()
  }, [])

  useEffect(() => {
    const cleanup = window.api.lmStudio.onChatChunk((data) => {
      if (data.id === chatIdRef.current) {
        streamRef.current += data.chunk
        setCurrentResponse(streamRef.current)
      }
    })

    const cleanupEnd = window.api.lmStudio.onChatEnd((data) => {
      if (data.id === chatIdRef.current) {
        const final = streamRef.current
        setStreaming(false)
        setCurrentResponse('')
        streamRef.current = ''
        chatIdRef.current = null
        if (final) {
          const conv = useAppStore.getState().selectedConversation
          if (conv) addMessage(conv.id, 'assistant', final)
        }
        setToolCalls([])
      }
    })

    const cleanupError = window.api.lmStudio.onChatError((data) => {
      if (data.id === chatIdRef.current) {
        setStreaming(false)
        setCurrentResponse('')
        streamRef.current = ''
        chatIdRef.current = null
        setToolCalls([])
      }
    })

    const cleanupToolStart = window.api.lmStudio.onToolStart(() => {
      setToolCalls([])
    })

    const cleanupToolCall = window.api.lmStudio.onToolCall((data) => {
      setToolCalls((prev) => [...prev, { tool: data.tool, args: data.args }])
    })

    const cleanupToolResult = window.api.lmStudio.onToolResult((data) => {
      setToolCalls((prev) => prev.map((tc) => tc.tool === data.tool ? { ...tc, result: data.result } : tc))
      if (selectedProject) loadFileTree(selectedProject.rootPath)
    })

    return () => {
      cleanup()
      cleanupEnd()
      cleanupError()
      cleanupToolStart()
      cleanupToolCall()
      cleanupToolResult()
    }
  }, [addMessage, selectedProject, loadFileTree])

  useEffect(() => {
    if (selectedProject && !selectedProject.agentId && agents.length > 0) {
      updateProject(selectedProject.id, { agentId: agents[0].id })
    }
  }, [selectedProject, agents])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, currentResponse])

  const handleSend = useCallback(async () => {
    if (!input.trim() || streaming || !selectedProject || !selectedProject.rootPath) return

    let conv = selectedConversation
    if (!conv) {
      const id = await createConversation(selectedProject.id, input.trim().slice(0, 50))
      const res = await window.api.conversations.getById(id)
      if (res.success) conv = res.conversation
    }
    if (!conv) return

    const userMsg: ChatMsg = { role: 'user', content: input.trim() }
    const allMessages = [...messages, userMsg]

    await addMessage(conv.id, 'user', userMsg.content)
    setInput('')
    setStreaming(true)
    setCurrentResponse('')
    streamRef.current = ''
    setAttachedContent('')
    setAttachedFile(null)

    const agent = useAppStore.getState().agents.find(a => a.id === selectedProject.agentId)
    let sysMsg = agent?.systemPrompt || 'You are a helpful assistant with file management capabilities. You can create, read, write, delete, and list files using the available tools. Always use tools when asked to manipulate files.'

    if (attachedContent) {
      sysMsg += `\n\n--- Attached file context (${attachedFile}) ---\n${attachedContent}`
    }

    const model = activeModel || agent?.model || ''

    const chatMessages = [
      { role: 'system', content: sysMsg },
      ...allMessages.map((m) => ({ role: m.role, content: m.content }))
    ]

    const id = window.api.lmStudio.chatWithTools(lmUrl, chatMessages, model, selectedProject.rootPath, {
      temperature: agent?.temperature ?? 0.7,
      top_p: agent?.top_p ?? 1.0
    })
    chatIdRef.current = id
  }, [input, streaming, selectedProject, selectedConversation, messages, addMessage, createConversation, lmUrl, attachedContent, attachedFile, activeModel, loadFileTree])

  function handleStop() {
    if (chatIdRef.current) window.api.lmStudio.abortChat(chatIdRef.current)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  async function handleNewChat() {
    if (!selectedProject) return
    await createConversation(selectedProject.id, 'New Conversation')
  }

  async function handleSelectConv(id: string) {
    const { selectConversation } = useAppStore.getState()
    await selectConversation(id)
  }

  async function handleDeleteConv(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    const { deleteConversation } = useAppStore.getState()
    await deleteConversation(id)
  }

  async function handleAttachFile(filePath: string) {
    const res = await window.api.file.readFile(filePath)
    if (res.success) {
      setAttachedContent(res.content)
      setAttachedFile(filePath.split('/').pop() || filePath)
      setShowAttach(false)
    }
  }

  function handleCopyConversation() {
    const text = messages.map(m => `${m.role}: ${m.content}`).join('\n\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleExportConversation() {
    if (!selectedConversation) return
    const text = messages.map(m => `${m.role}: ${m.content}`).join('\n\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedConversation.title.replace(/\s+/g, '-').toLowerCase()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleSaveTitle() {
    if (!selectedConversation || !titleInput.trim()) { setEditingTitle(false); return }
    await window.api.conversations.update(selectedConversation.id, { title: titleInput.trim() })
    setEditingTitle(false)
    const { loadConversations, selectedProject: proj } = useAppStore.getState()
    if (proj) loadConversations(proj.id)
  }

  function startEditTitle() {
    if (!selectedConversation) return
    setTitleInput(selectedConversation.title)
    setEditingTitle(true)
  }

  const agent = selectedProject ? agents.find(a => a.id === selectedProject.agentId) : null

  if (!selectedProject) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="mb-2 text-xl font-semibold text-zinc-300">Select a project</h2>
          <p className="text-sm text-zinc-500">Choose or create a project to start chatting</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full">
      <div className="flex w-56 flex-col border-r border-zinc-800">
        <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-2">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Chats</span>
          <button onClick={handleNewChat} className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((c) => (
            <div
              key={c.id}
              onClick={() => handleSelectConv(c.id)}
              className={`flex cursor-pointer items-center justify-between px-3 py-2 text-xs ${selectedConversation?.id === c.id ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/50'}`}
            >
              <span className="truncate flex-1">{c.title}</span>
              <button onClick={(e) => handleDeleteConv(c.id, e)} className="ml-1 rounded p-0.5 text-zinc-600 hover:text-red-400">
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/50 px-4 py-2">
          <div className="flex items-center gap-4">
            {agent && (
              <div>
                <span className="text-xs font-medium text-zinc-300">{agent.name}</span>
                {agent.systemPrompt && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-zinc-600">{agent.systemPrompt}</p>
                )}
              </div>
            )}
            <select
              value={activeModel}
              onChange={(e) => setActiveModel(e.target.value)}
              className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-200 focus:border-zinc-500 focus:outline-none"
            >
              {lmModels.length === 0 ? (
                <option>No models loaded</option>
              ) : (
                lmModels.map((m) => (
                  <option key={m.id} value={m.id}>{m.name || m.id}</option>
                ))
              )}
            </select>
          </div>
          <div className="flex items-center gap-2">
            {attachedFile && (
              <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">📎 {attachedFile}</span>
            )}
            {selectedConversation && editingTitle ? (
              <input
                autoFocus
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
                className="rounded border border-zinc-600 bg-zinc-800 px-2 py-1 text-xs text-zinc-100 focus:border-zinc-400 focus:outline-none"
              />
            ) : (
              selectedConversation && (
                <button onClick={startEditTitle} className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300">
                  {selectedConversation.title}
                </button>
              )
            )}
            <div className="relative">
              <button onClick={() => setShowAttach(!showAttach)} className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300" title="Attach file">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
              </button>
              {showAttach && (
                <div className="absolute right-0 top-full z-50 mt-1 w-64 max-h-64 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl">
                  {fileTree.filter(f => !f.isDirectory).map(f => (
                    <button
                      key={f.path}
                      onClick={() => handleAttachFile(f.path)}
                      className="w-full px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800"
                    >
                      {f.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative group">
              <button className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300" title="Export">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14m0 0l-5-5m5 5l5-5" /></svg>
              </button>
              <div className="absolute right-0 top-full z-50 mt-1 hidden w-40 rounded-lg border border-zinc-800 bg-zinc-900 py-1 shadow-xl group-hover:block">
                <button onClick={handleCopyConversation} className="w-full px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800">
                  {copied ? 'Copied!' : 'Copy'}
                </button>
                <button onClick={handleExportConversation} className="w-full px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-zinc-800">
                  Export as .txt
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {messages.length === 0 && !currentResponse ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <h2 className="mb-2 text-lg font-medium text-zinc-400">Start a conversation</h2>
                <p className="text-sm text-zinc-600">Send a message to begin</p>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-lg px-4 py-2 text-sm ${msg.role === 'user' ? 'bg-zinc-700 text-zinc-100' : 'bg-zinc-800 text-zinc-300'}`}>
                    <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                  </div>
                </div>
              ))}
              {toolCalls.length > 0 && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] space-y-1">
                    {toolCalls.map((tc, i) => (
                      <div key={i} className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs">
                        <div className="flex items-center gap-2 text-zinc-400">
                          <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                          <span className="font-mono">{tc.tool}</span>
                          {tc.result && (
                            <span className="ml-auto text-green-400">Done</span>
                          )}
                        </div>
                        <pre className="mt-1 text-zinc-600">{JSON.stringify(tc.args, null, 2).slice(0, 100)}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {currentResponse && (
                <div className="flex justify-start">
                  <div className="max-w-[80%] rounded-lg bg-zinc-800 px-4 py-2 text-sm text-zinc-300">
                    <pre className="whitespace-pre-wrap font-sans">{currentResponse}</pre>
                    <span className="ml-1 inline-block h-4 w-2 animate-pulse bg-zinc-400" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="border-t border-zinc-800 p-4">
          {!lmConnected && (
            <div className="mx-auto max-w-3xl mb-2 rounded-md border border-red-800/50 bg-red-900/20 px-3 py-2 text-xs text-red-400">
              LM Studio is not connected. Start LM Studio and ensure the server is running.
            </div>
          )}
          <div className="mx-auto max-w-3xl flex gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              className="flex-1 resize-none rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 placeholder-zinc-600 focus:border-zinc-500 focus:outline-none"
            />
            {streaming ? (
              <button onClick={handleStop} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Stop</button>
            ) : (
              <button onClick={handleSend} disabled={!input.trim() || !lmConnected} className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 disabled:opacity-50 hover:bg-zinc-200">Send</button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
