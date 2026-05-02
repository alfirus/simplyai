import { app, ipcMain, dialog, net, BrowserWindow } from "electron";
import path, { join } from "path";
import Database from "better-sqlite3";
import fs from "fs/promises";
import fsSync from "fs";
import __cjs_mod__ from "node:module";
const __filename = import.meta.filename;
const __dirname = import.meta.dirname;
const require2 = __cjs_mod__.createRequire(import.meta.url);
const DB_PATH = join(app.getPath("userData"), "simplyai.db");
let db;
function getDB() {
  if (!db) {
    throw new Error("Database not initialized");
  }
  return db;
}
async function initDB() {
  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      system_prompt TEXT NOT NULL DEFAULT '',
      model TEXT NOT NULL DEFAULT '',
      temperature REAL NOT NULL DEFAULT 0.7,
      top_p REAL NOT NULL DEFAULT 1.0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      root_path TEXT NOT NULL,
      agent_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT 'New Conversation',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO settings (key, value) VALUES ('theme', 'dark');
    INSERT OR IGNORE INTO settings (key, value) VALUES ('lmstudio_url', 'http://localhost:1234');
  `);
}
function registerFileHandlers() {
  ipcMain.handle("file:read", async (_event, filePath) => {
    try {
      const content = await fs.readFile(filePath, "utf-8");
      return { success: true, content };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:write", async (_event, filePath, content) => {
    try {
      await fs.writeFile(filePath, content, "utf-8");
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:delete", async (_event, filePath) => {
    try {
      try {
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          await fs.rm(filePath, { recursive: true });
        } else {
          await fs.unlink(filePath);
        }
      } catch (statErr) {
        if (statErr.code === "ENOENT") {
          return { success: false, error: "File not found" };
        }
        throw statErr;
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:listDir", async (_event, dirPath) => {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const items = await Promise.all(
        entries.map(async (entry) => {
          const fullPath = path.join(dirPath, entry.name);
          let size = 0;
          let modifiedAt = "";
          try {
            const stat = await fs.stat(fullPath);
            size = stat.size;
            modifiedAt = stat.mtime.toISOString();
          } catch {
          }
          return {
            name: entry.name,
            path: fullPath,
            isDirectory: entry.isDirectory(),
            size,
            modifiedAt
          };
        })
      );
      return { success: true, items: items.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      }) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:createDir", async (_event, dirPath) => {
    try {
      await fs.mkdir(dirPath, { recursive: true });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:createFile", async (_event, filePath) => {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(filePath, "", "utf-8");
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:rename", async (_event, oldPath, newPath) => {
    try {
      await fs.rename(oldPath, newPath);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  ipcMain.handle("file:openDialog", async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"]
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { success: false, path: null };
    }
    return { success: true, path: result.filePaths[0] };
  });
}
const LOG_PATH = path.join(require2("os").homedir(), ".simplyai", "app.log");
const LOG_DIR = path.dirname(LOG_PATH);
if (!fsSync.existsSync(LOG_DIR)) {
  fsSync.mkdirSync(LOG_DIR, { recursive: true });
}
function log(level, message, data) {
  const entry = `[${(/* @__PURE__ */ new Date()).toISOString()}] [${level.toUpperCase()}] ${message}${data ? "\n" + JSON.stringify(data, null, 2) : ""}
`;
  fsSync.appendFileSync(LOG_PATH, entry);
  console.log(entry.trim());
}
const activeRequests = /* @__PURE__ */ new Map();
async function fetchJSON(url, options) {
  const response = await net.fetch(url, options);
  return response;
}
async function executeTool(toolName, args, projectRoot) {
  log("info", `executeTool: ${toolName}`, { args, projectRoot });
  if (!projectRoot || typeof projectRoot !== "string") {
    log("error", `No valid project root for tool: ${toolName}`, { projectRoot });
    return { success: false, error: "No project root configured. Please select a project first." };
  }
  try {
    switch (toolName) {
      case "create_file": {
        const { file_path, content = "" } = args;
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path);
        log("info", `Creating file: ${fullPath}`);
        await fs.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.writeFile(fullPath, content, "utf-8");
        return { success: true, message: `Created file: ${fullPath}` };
      }
      case "read_file": {
        const { file_path } = args;
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path);
        log("info", `Reading file: ${fullPath}`);
        const content = await fs.readFile(fullPath, "utf-8");
        return { success: true, content, file_path };
      }
      case "write_file": {
        const { file_path, content } = args;
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path);
        log("info", `Writing file: ${fullPath}`);
        await fs.mkdir(path.dirname(fullPath), { recursive: true });
        await fs.writeFile(fullPath, content, "utf-8");
        return { success: true, message: `Updated file: ${fullPath}` };
      }
      case "delete_file": {
        const { file_path } = args;
        const fullPath = path.isAbsolute(file_path) ? file_path : path.join(projectRoot, file_path);
        log("info", `Deleting file: ${fullPath}`);
        await fs.rm(fullPath, { force: true, recursive: true });
        return { success: true, message: `Deleted: ${fullPath}` };
      }
      case "list_files": {
        const { dir_path = "." } = args;
        const fullPath = path.isAbsolute(dir_path) ? dir_path : path.join(projectRoot, dir_path);
        log("info", `Listing directory: ${fullPath}`);
        const entries = await fs.readdir(fullPath, { withFileTypes: true });
        const items = entries.map((e) => ({ name: e.name, type: e.isDirectory() ? "directory" : "file" }));
        return { success: true, items, dir_path: fullPath };
      }
      default:
        log("warn", `Unknown tool: ${toolName}`);
        return { success: false, error: `Unknown tool: ${toolName}` };
    }
  } catch (err) {
    log("error", `Tool execution failed: ${toolName}`, err);
    return { success: false, error: err.message };
  }
}
const TOOLS = [
  {
    type: "function",
    function: {
      name: "create_file",
      description: "Create a new file with optional content. Use this when asked to create, make, or generate a file.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Path to the file to create (relative to project root or absolute)" },
          content: { type: "string", description: "Content to write to the file" }
        },
        required: ["file_path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read the contents of a file.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Path to the file to read" }
        },
        required: ["file_path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "write_file",
      description: "Write content to an existing file or create a new one.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Path to the file to write" },
          content: { type: "string", description: "Content to write" }
        },
        required: ["file_path", "content"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "delete_file",
      description: "Delete a file or directory.",
      parameters: {
        type: "object",
        properties: {
          file_path: { type: "string", description: "Path to the file or directory to delete" }
        },
        required: ["file_path"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "list_files",
      description: "List files and directories in a path.",
      parameters: {
        type: "object",
        properties: {
          dir_path: { type: "string", description: "Directory to list (defaults to project root)" }
        }
      }
    }
  }
];
function registerLMStudioHandlers() {
  ipcMain.handle("lmstudio:check", async (_event, baseUrl) => {
    try {
      const res = await fetchJSON(`${baseUrl}/v1/models`);
      if (res.ok) {
        return { success: true, message: "Connected" };
      }
      return { success: false, message: `Server returned ${res.status}` };
    } catch (error) {
      return { success: false, message: error.message };
    }
  });
  ipcMain.handle("lmstudio:listModels", async (_event, baseUrl) => {
    try {
      const res = await fetchJSON(`${baseUrl}/v1/models`);
      if (!res.ok) {
        return { success: false, models: [] };
      }
      const data = await res.json();
      return { success: true, models: data.data };
    } catch {
      return { success: false, models: [] };
    }
  });
  ipcMain.on("lmstudio:chat", async (_event, id, baseUrl, messages, model, options) => {
    const controller = new AbortController();
    activeRequests.set(id, controller);
    try {
      const res = await net.fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        body: JSON.stringify({
          messages,
          model,
          stream: true,
          temperature: options?.temperature ?? 0.7,
          top_p: options?.top_p ?? 1
        }),
        headers: { "Content-Type": "application/json" }
      });
      if (!res.ok) {
        const errorText = await res.text();
        _event.sender.send("lmstudio:error", { id, error: `HTTP ${res.status}: ${errorText}` });
        activeRequests.delete(id);
        return;
      }
      const reader = res.body?.getReader();
      if (!reader) {
        _event.sender.send("lmstudio:error", { id, error: "No response body" });
        activeRequests.delete(id);
        return;
      }
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith("data:")) continue;
          const data = trimmed.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              _event.sender.send("lmstudio:chunk", { id, chunk: content });
            }
          } catch {
          }
        }
      }
      _event.sender.send("lmstudio:end", { id });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        _event.sender.send("lmstudio:end", { id });
      } else {
        _event.sender.send("lmstudio:error", { id, error: error.message });
      }
    } finally {
      activeRequests.delete(id);
    }
  });
  ipcMain.on("lmstudio:chat_with_tools", async (_event, id, baseUrl, messages, model, projectRoot, options) => {
    const controller = new AbortController();
    activeRequests.set(id, controller);
    log("info", `chat_with_tools: id=${id}, model=${model}, projectRoot=${projectRoot}`, { messageCount: messages.length });
    const timeoutMs = 12e4;
    const timeoutId = setTimeout(() => {
      controller.abort();
      _event.sender.send("lmstudio:error", { id, error: `Model request timed out after ${timeoutMs / 1e3}s. Is the model loaded in LM Studio?` });
    }, timeoutMs);
    try {
      log("info", "Sending initial request with tools to model...");
      const res = await net.fetch(`${baseUrl}/v1/chat/completions`, {
        method: "POST",
        body: JSON.stringify({
          messages,
          model,
          tools: TOOLS,
          stream: false,
          temperature: options?.temperature ?? 0.7,
          top_p: options?.top_p ?? 1
        }),
        headers: { "Content-Type": "application/json" },
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (!res.ok) {
        const errorText = await res.text();
        log("error", `Initial request failed: HTTP ${res.status}`, errorText);
        _event.sender.send("lmstudio:error", { id, error: `HTTP ${res.status}: ${errorText}` });
        activeRequests.delete(id);
        return;
      }
      const data = await res.json();
      log("info", "Model response received", { choices: data.choices?.map((c) => ({ content_preview: c.message?.content?.slice(0, 50), has_tool_calls: !!c.message?.tool_calls })) });
      const choice = data.choices?.[0]?.message;
      if (!choice) {
        log("error", "No response from model", data);
        _event.sender.send("lmstudio:error", { id, error: "No response from model" });
        activeRequests.delete(id);
        return;
      }
      if (choice.tool_calls && choice.tool_calls.length > 0) {
        log("info", `Model wants to use ${choice.tool_calls.length} tool(s)`);
        _event.sender.send("lmstudio:tool_start", { id });
        const toolResults = [];
        for (const tc of choice.tool_calls) {
          let args = {};
          try {
            args = JSON.parse(tc.function.arguments);
          } catch (parseErr) {
            log("error", `Failed to parse tool arguments for ${tc.function.name}`, parseErr);
            toolResults.push({
              role: "tool",
              tool_call_id: tc.id,
              content: JSON.stringify({ error: "Invalid JSON arguments" })
            });
            continue;
          }
          log("info", `Executing tool: ${tc.function.name}`, args);
          _event.sender.send("lmstudio:tool_call", { id, tool: tc.function.name, args });
          const result = await executeTool(tc.function.name, args, projectRoot);
          toolResults.push({
            role: "tool",
            tool_call_id: tc.id,
            content: JSON.stringify(result)
          });
          log("info", `Tool result: ${tc.function.name}`, result);
          _event.sender.send("lmstudio:tool_result", { id, tool: tc.function.name, result });
        }
        const followUpMessages = [
          ...messages,
          { role: "assistant", content: choice.content, tool_calls: choice.tool_calls },
          ...toolResults
        ];
        log("info", "Sending follow-up request to model...");
        const followUpRes = await net.fetch(`${baseUrl}/v1/chat/completions`, {
          method: "POST",
          body: JSON.stringify({
            messages: followUpMessages,
            model,
            stream: true,
            temperature: options?.temperature ?? 0.7,
            top_p: options?.top_p ?? 1
          }),
          headers: { "Content-Type": "application/json" },
          signal: controller.signal
        });
        if (!followUpRes.ok) {
          const errorText = await followUpRes.text();
          log("error", `Follow-up request failed: HTTP ${followUpRes.status}`, errorText);
          _event.sender.send("lmstudio:error", { id, error: `Tool follow-up HTTP ${followUpRes.status}: ${errorText}` });
          activeRequests.delete(id);
          return;
        }
        const reader = followUpRes.body?.getReader();
        if (!reader) {
          _event.sender.send("lmstudio:error", { id, error: "No response body after tools" });
          activeRequests.delete(id);
          return;
        }
        const decoder = new TextDecoder();
        let buffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data:")) continue;
            const data2 = trimmed.slice(6).trim();
            if (data2 === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data2);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                _event.sender.send("lmstudio:chunk", { id, chunk: content });
              }
            } catch {
            }
          }
        }
      } else if (choice.content) {
        log("info", "Model did not use tools, streaming direct response");
        _event.sender.send("lmstudio:chunk", { id, chunk: choice.content });
      } else {
        log("warn", "Model returned no content and no tool calls", choice);
      }
      log("info", "Chat with tools completed");
      _event.sender.send("lmstudio:end", { id });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        log("info", "Request aborted");
        _event.sender.send("lmstudio:end", { id });
      } else {
        log("error", "Fatal error in chat_with_tools", error);
        _event.sender.send("lmstudio:error", { id, error: error.message });
      }
    } finally {
      activeRequests.delete(id);
    }
  });
  ipcMain.on("lmstudio:abort", (_event, id) => {
    const controller = activeRequests.get(id);
    if (controller) {
      controller.abort();
      activeRequests.delete(id);
    }
  });
}
function registerConversationHandlers() {
  ipcMain.handle("conversation:create", (_event, data) => {
    const db2 = getDB();
    const id = `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db2.prepare("INSERT INTO conversations (id, project_id, title) VALUES (?, ?, ?)").run(id, data.projectId, data.title);
    return { success: true, id };
  });
  ipcMain.handle("conversation:getByProject", (_event, projectId) => {
    const db2 = getDB();
    const convs = db2.prepare("SELECT * FROM conversations WHERE project_id = ? ORDER BY updated_at DESC").all(projectId);
    return { success: true, conversations: convs };
  });
  ipcMain.handle("conversation:getById", (_event, id) => {
    const db2 = getDB();
    const conv = db2.prepare("SELECT * FROM conversations WHERE id = ?").get(id);
    return { success: !!conv, conversation: conv || null };
  });
  ipcMain.handle("conversation:update", (_event, id, data) => {
    const db2 = getDB();
    db2.prepare("UPDATE conversations SET title = COALESCE(?, title), updated_at = datetime('now') WHERE id = ?").run(data.title, id);
    return { success: true };
  });
  ipcMain.handle("conversation:delete", (_event, id) => {
    const db2 = getDB();
    db2.prepare("DELETE FROM conversations WHERE id = ?").run(id);
    return { success: true };
  });
  ipcMain.handle("message:add", (_event, data) => {
    const db2 = getDB();
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    db2.prepare("INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)").run(id, data.conversationId, data.role, data.content);
    db2.prepare("UPDATE conversations SET updated_at = datetime('now') WHERE id = ?").run(data.conversationId);
    return { success: true, id };
  });
  ipcMain.handle("message:getByConversation", (_event, conversationId) => {
    const db2 = getDB();
    const msgs = db2.prepare("SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC").all(conversationId);
    return { success: true, messages: msgs };
  });
  ipcMain.handle("message:delete", (_event, id) => {
    const db2 = getDB();
    db2.prepare("DELETE FROM messages WHERE id = ?").run(id);
    return { success: true };
  });
}
function registerAgentHandlers() {
  ipcMain.handle("agent:create", (_event, data) => {
    const db2 = getDB();
    const id = `agent_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const stmt = db2.prepare(`
      INSERT INTO agents (id, name, system_prompt, model, temperature, top_p)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, data.name, data.systemPrompt, data.model, data.temperature, data.top_p);
    return { success: true, id };
  });
  ipcMain.handle("agent:getAll", () => {
    const db2 = getDB();
    const agents = db2.prepare("SELECT * FROM agents ORDER BY updated_at DESC").all();
    return { success: true, agents };
  });
  ipcMain.handle("agent:getById", (_event, id) => {
    const db2 = getDB();
    const agent = db2.prepare("SELECT * FROM agents WHERE id = ?").get(id);
    if (!agent) return { success: false, agent: null };
    return { success: true, agent };
  });
  ipcMain.handle("agent:update", (_event, id, data) => {
    const db2 = getDB();
    const fields = [];
    const values = [];
    if (data.name !== void 0) {
      fields.push("name = ?");
      values.push(data.name);
    }
    if (data.systemPrompt !== void 0) {
      fields.push("system_prompt = ?");
      values.push(data.systemPrompt);
    }
    if (data.model !== void 0) {
      fields.push("model = ?");
      values.push(data.model);
    }
    if (data.temperature !== void 0) {
      fields.push("temperature = ?");
      values.push(data.temperature);
    }
    if (data.top_p !== void 0) {
      fields.push("top_p = ?");
      values.push(data.top_p);
    }
    fields.push("updated_at = datetime('now')");
    values.push(id);
    const stmt = db2.prepare(`UPDATE agents SET ${fields.join(", ")} WHERE id = ?`);
    stmt.run(...values);
    return { success: true };
  });
  ipcMain.handle("agent:delete", (_event, id) => {
    const db2 = getDB();
    db2.prepare("DELETE FROM agents WHERE id = ?").run(id);
    return { success: true };
  });
}
function registerProjectHandlers() {
  ipcMain.handle("project:create", (_event, data) => {
    const db2 = getDB();
    const id = `proj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const stmt = db2.prepare(`
      INSERT INTO projects (id, name, root_path, agent_id)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(id, data.name, data.rootPath, data.agentId);
    return { success: true, id };
  });
  ipcMain.handle("project:getAll", () => {
    const db2 = getDB();
    const projects = db2.prepare(`
      SELECT p.*, a.name as agent_name
      FROM projects p
      LEFT JOIN agents a ON p.agent_id = a.id
      ORDER BY p.updated_at DESC
    `).all();
    return { success: true, projects };
  });
  ipcMain.handle("project:getById", (_event, id) => {
    const db2 = getDB();
    const project = db2.prepare(`
      SELECT p.*, a.name as agent_name
      FROM projects p
      LEFT JOIN agents a ON p.agent_id = a.id
      WHERE p.id = ?
    `).get(id);
    if (!project) return { success: false, project: null };
    return { success: true, project };
  });
  ipcMain.handle("project:update", (_event, id, data) => {
    const db2 = getDB();
    const fields = [];
    const values = [];
    if (data.name !== void 0) {
      fields.push("name = ?");
      values.push(data.name);
    }
    if (data.rootPath !== void 0) {
      fields.push("root_path = ?");
      values.push(data.rootPath);
    }
    if (data.agentId !== void 0) {
      fields.push("agent_id = ?");
      values.push(data.agentId);
    }
    fields.push("updated_at = datetime('now')");
    values.push(id);
    const stmt = db2.prepare(`UPDATE projects SET ${fields.join(", ")} WHERE id = ?`);
    stmt.run(...values);
    return { success: true };
  });
  ipcMain.handle("project:delete", (_event, id) => {
    const db2 = getDB();
    db2.prepare("DELETE FROM projects WHERE id = ?").run(id);
    return { success: true };
  });
}
let mainWindow = null;
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: "hiddenInset",
    webPreferences: {
      preload: join(__dirname, "../preload/index.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  if (process.env.NODE_ENV === "development") {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
app.whenReady().then(async () => {
  await initDB();
  registerFileHandlers();
  registerLMStudioHandlers();
  registerConversationHandlers();
  registerAgentHandlers();
  registerProjectHandlers();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
