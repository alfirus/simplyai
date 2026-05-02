import { ipcMain, net } from 'electron'
import fs from 'fs/promises'
import path from 'path'
import fsSync from 'fs'

const LOG_PATH = path.join(require('os').homedir(), '.simplyai', 'app.log')
const LOG_DIR = path.dirname(LOG_PATH)

if (!fsSync.existsSync(LOG_DIR)) {
  fsSync.mkdirSync(LOG_DIR, { recursive: true })
}

function log(level: 'info' | 'error' | 'warn', message: string, data?: unknown) {
  const entry = `[${new Date().toISOString()}] [${level.toUpperCase()}] ${message}${data ? '\n' + JSON.stringify(data, null, 2) : ''}\n`
  fsSync.appendFileSync(LOG_PATH, entry)
  console.log(entry.trim())
}

const activeRequests = new Map<string, AbortController>()

async function fetchJSON(url: string, options?: RequestInit) {
  const response = await net.fetch(url, options)
  return response
}

async function executeTool(toolName: string, args: Record<string, unknown>, projectRoot: string) {
  log('info', `executeTool: ${toolName}`, { args, projectRoot })
  if (!projectRoot || typeof projectRoot !== 'string') {
    log('error', `No valid project root for tool: ${toolName}`, { projectRoot })
    return { success: false, error: 'No project root configured. Please select a project first.' }
  }
  try {
    switch (toolName) {
      case 'create_file': {
        const { file_path, content = '' } = args as { file_path: string; content?: string }
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path)
        log('info', `Creating file: ${fullPath}`)
        await fs.mkdir(path.dirname(fullPath), { recursive: true })
        await fs.writeFile(fullPath, content, 'utf-8')
        return { success: true, message: `Created file: ${fullPath}` }
      }
      case 'read_file': {
        const { file_path } = args as { file_path: string }
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path)
        log('info', `Reading file: ${fullPath}`)
        const content = await fs.readFile(fullPath, 'utf-8')
        return { success: true, content, file_path }
      }
      case 'write_file': {
        const { file_path, content } = args as { file_path: string; content: string }
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path)
        log('info', `Writing file: ${fullPath}`)
        await fs.mkdir(path.dirname(fullPath), { recursive: true })
        await fs.writeFile(fullPath, content, 'utf-8')
        return { success: true, message: `Updated file: ${fullPath}` }
      }
      case 'delete_file': {
        const { file_path } = args as { file_path: string }
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path)
        log('info', `Deleting file: ${fullPath}`)
        await fs.rm(fullPath, { force: true, recursive: true })
        return { success: true, message: `Deleted: ${fullPath}` }
      }
      case 'list_files': {
        const { dir_path = '.' } = args as { dir_path?: string }
        const fullPath = path.isAbsolute(dir_path) ? dir_path : path.join(projectRoot, dir_path)
        log('info', `Listing directory: ${fullPath}`)
        const entries = await fs.readdir(fullPath, { withFileTypes: true })
        const items = entries.map(e => ({ name: e.name, type: e.isDirectory() ? 'directory' : 'file' }))
        return { success: true, items, dir_path: fullPath }
      }
      default:
        log('warn', `Unknown tool: ${toolName}`)
        return { success: false, error: `Unknown tool: ${toolName}` }
    }
  } catch (err: unknown) {
    log('error', `Tool execution failed: ${toolName}`, err)
    return { success: false, error: (err as Error).message }
  }
}

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'create_file',
      description: 'Create a new file with optional content. Use this when asked to create, make, or generate a file.',
      parameters: {
        type: 'object',
        properties: {
          file_path: { type: 'string', description: 'Path to the file to create (relative to project root or absolute)' },
          content: { type: 'string', description: 'Content to write to the file' }
        },
        required: ['file_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the contents of a file.',
      parameters: {
        type: 'object',
        properties: {
          file_path: { type: 'string', description: 'Path to the file to read' }
        },
        required: ['file_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write content to an existing file or create a new one.',
      parameters: {
        type: 'object',
        properties: {
          file_path: { type: 'string', description: 'Path to the file to write' },
          content: { type: 'string', description: 'Content to write' }
        },
        required: ['file_path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'delete_file',
      description: 'Delete a file or directory.',
      parameters: {
        type: 'object',
        properties: {
          file_path: { type: 'string', description: 'Path to the file or directory to delete' }
        },
        required: ['file_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_files',
      description: 'List files and directories in a path.',
      parameters: {
        type: 'object',
        properties: {
          dir_path: { type: 'string', description: 'Directory to list (defaults to project root)' }
        }
      }
    }
  }
]

export function registerLMStudioHandlers() {
  ipcMain.handle('lmstudio:check', async (_event, baseUrl: string) => {
    try {
      const res = await fetchJSON(`${baseUrl}/v1/models`)
      if (res.ok) {
        return { success: true, message: 'Connected' }
      }
      return { success: false, message: `Server returned ${res.status}` }
    } catch (error: unknown) {
      return { success: false, message: (error as Error).message }
    }
  })

  ipcMain.handle('lmstudio:listModels', async (_event, baseUrl: string) => {
    try {
      const res = await fetchJSON(`${baseUrl}/v1/models`)
      if (!res.ok) {
        return { success: false, models: [] }
      }
      const data = await res.json() as { data: Array<{id: string, name?: string}> }
      return { success: true, models: data.data }
    } catch {
      return { success: false, models: [] }
    }
  })

  ipcMain.on('lmstudio:chat', async (_event, id: string, baseUrl: string, messages: Array<{role: string, content: string}>, model: string, options?: {temperature?: number, top_p?: number}) => {
    const controller = new AbortController()
    activeRequests.set(id, controller)

    try {
      const res = await net.fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        body: JSON.stringify({
          messages,
          model,
          stream: true,
          temperature: options?.temperature ?? 0.7,
          top_p: options?.top_p ?? 1.0
        }),
        headers: { 'Content-Type': 'application/json' }
      })

      if (!res.ok) {
        const errorText = await res.text()
        _event.sender.send('lmstudio:error', { id, error: `HTTP ${res.status}: ${errorText}` })
        activeRequests.delete(id)
        return
      }

      const reader = res.body?.getReader()
      if (!reader) {
        _event.sender.send('lmstudio:error', { id, error: 'No response body' })
        activeRequests.delete(id)
        return
      }

      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue
          const data = trimmed.slice(6).trim()
          if (data === '[DONE]') continue

          try {
            const parsed = JSON.parse(data) as { choices?: Array<{delta?: {content?: string}}> }
            const content = parsed.choices?.[0]?.delta?.content
            if (content) {
              _event.sender.send('lmstudio:chunk', { id, chunk: content })
            }
          } catch {
            // skip malformed JSON
          }
        }
      }

      _event.sender.send('lmstudio:end', { id })
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        _event.sender.send('lmstudio:end', { id })
      } else {
        _event.sender.send('lmstudio:error', { id, error: (error as Error).message })
      }
    } finally {
      activeRequests.delete(id)
    }
  })

  ipcMain.on('lmstudio:chat_with_tools', async (_event, id: string, baseUrl: string, messages: Array<{role: string, content?: string, tool_calls?: unknown[]; tool_call_id?: string}>, model: string, projectRoot: string, options?: {temperature?: number, top_p?: number}) => {
    const controller = new AbortController()
    activeRequests.set(id, controller)

    log('info', `chat_with_tools: id=${id}, model=${model}, projectRoot=${projectRoot}`, { messageCount: messages.length })

    const timeoutMs = 120_000 // 2 min max wait for model response
    const timeoutId = setTimeout(() => {
      controller.abort()
      _event.sender.send('lmstudio:error', { id, error: `Model request timed out after ${timeoutMs / 1000}s. Is the model loaded in LM Studio?` })
    }, timeoutMs)

    try {
      log('info', 'Sending initial request with tools to model...')
      const res = await net.fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        body: JSON.stringify({
          messages,
          model,
          tools: TOOLS,
          stream: false,
          temperature: options?.temperature ?? 0.7,
          top_p: options?.top_p ?? 1.0
        }),
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!res.ok) {
        const errorText = await res.text()
        log('error', `Initial request failed: HTTP ${res.status}`, errorText)
        _event.sender.send('lmstudio:error', { id, error: `HTTP ${res.status}: ${errorText}` })
        activeRequests.delete(id)
        return
      }

      const data = await res.json() as {
        choices?: Array<{
          message?: {
            content?: string
            tool_calls?: Array<{
              id: string
              function: { name: string; arguments: string }
            }>
          }
        }>
      }

      log('info', 'Model response received', { choices: data.choices?.map(c => ({ content_preview: c.message?.content?.slice(0, 50), has_tool_calls: !!(c.message?.tool_calls) })) })

      const choice = data.choices?.[0]?.message
      if (!choice) {
        log('error', 'No response from model', data)
        _event.sender.send('lmstudio:error', { id, error: 'No response from model' })
        activeRequests.delete(id)
        return
      }

      if (choice.tool_calls && choice.tool_calls.length > 0) {
        log('info', `Model wants to use ${choice.tool_calls.length} tool(s)`)
        _event.sender.send('lmstudio:tool_start', { id })
        const toolResults = []
        for (const tc of choice.tool_calls) {
          let args: Record<string, unknown> = {}
          try {
            args = JSON.parse(tc.function.arguments)
          } catch (parseErr: unknown) {
            log('error', `Failed to parse tool arguments for ${tc.function.name}`, parseErr)
            toolResults.push({
              role: 'tool',
              tool_call_id: tc.id,
              content: JSON.stringify({ error: 'Invalid JSON arguments' })
            })
            continue
          }

          log('info', `Executing tool: ${tc.function.name}`, args)
          _event.sender.send('lmstudio:tool_call', { id, tool: tc.function.name, args })

          const result = await executeTool(tc.function.name, args, projectRoot)
          toolResults.push({
            role: 'tool',
            tool_call_id: tc.id,
            content: JSON.stringify(result)
          })

          log('info', `Tool result: ${tc.function.name}`, result)
          _event.sender.send('lmstudio:tool_result', { id, tool: tc.function.name, result })
        }

        const followUpMessages = [
          ...messages,
          { role: 'assistant', content: choice.content, tool_calls: choice.tool_calls },
          ...toolResults
        ]

        log('info', 'Sending follow-up request to model...')
        const followUpRes = await net.fetch(`${baseUrl}/v1/chat/completions`, {
          method: 'POST',
          body: JSON.stringify({
            messages: followUpMessages,
            model,
            stream: true,
            temperature: options?.temperature ?? 0.7,
            top_p: options?.top_p ?? 1.0
          }),
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal
        })

        if (!followUpRes.ok) {
          const errorText = await followUpRes.text()
          log('error', `Follow-up request failed: HTTP ${followUpRes.status}`, errorText)
          _event.sender.send('lmstudio:error', { id, error: `Tool follow-up HTTP ${followUpRes.status}: ${errorText}` })
          activeRequests.delete(id)
          return
        }

        const reader = followUpRes.body?.getReader()
        if (!reader) {
          _event.sender.send('lmstudio:error', { id, error: 'No response body after tools' })
          activeRequests.delete(id)
          return
        }

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || !trimmed.startsWith('data:')) continue
            const data = trimmed.slice(6).trim()
            if (data === '[DONE]') continue

            try {
              const parsed = JSON.parse(data) as { choices?: Array<{delta?: {content?: string}}> }
              const content = parsed.choices?.[0]?.delta?.content
              if (content) {
                _event.sender.send('lmstudio:chunk', { id, chunk: content })
              }
            } catch {
              // skip malformed JSON
            }
          }
        }
      } else if (choice.content) {
        log('info', 'Model did not use tools, streaming direct response')
        _event.sender.send('lmstudio:chunk', { id, chunk: choice.content })
      } else {
        log('warn', 'Model returned no content and no tool calls', choice)
      }

      log('info', 'Chat with tools completed')
      _event.sender.send('lmstudio:end', { id })
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        log('info', 'Request aborted')
        _event.sender.send('lmstudio:end', { id })
      } else {
        log('error', 'Fatal error in chat_with_tools', error)
        _event.sender.send('lmstudio:error', { id, error: (error as Error).message })
      }
    } finally {
      activeRequests.delete(id)
    }
  })

  ipcMain.on('lmstudio:abort', (_event, id: string) => {
    const controller = activeRequests.get(id)
    if (controller) {
      controller.abort()
      activeRequests.delete(id)
    }
  })
}
