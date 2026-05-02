"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("api", {
  file: {
    readFile: (path) => electron.ipcRenderer.invoke("file:read", path),
    writeFile: (path, content) => electron.ipcRenderer.invoke("file:write", path, content),
    deleteFile: (path) => electron.ipcRenderer.invoke("file:delete", path),
    listDirectory: (path) => electron.ipcRenderer.invoke("file:listDir", path),
    createDirectory: (path) => electron.ipcRenderer.invoke("file:createDir", path),
    createFile: (path) => electron.ipcRenderer.invoke("file:createFile", path),
    renameFile: (oldPath, newPath) => electron.ipcRenderer.invoke("file:rename", oldPath, newPath),
    openDialog: () => electron.ipcRenderer.invoke("file:openDialog")
  },
  lmStudio: {
    checkConnection: (baseUrl) => electron.ipcRenderer.invoke("lmstudio:check", baseUrl),
    listModels: (baseUrl) => electron.ipcRenderer.invoke("lmstudio:listModels", baseUrl),
    chat: (baseUrl, messages, model, options) => {
      const id = Math.random().toString(36).slice(2);
      electron.ipcRenderer.send("lmstudio:chat", id, baseUrl, messages, model, options);
      return id;
    },
    chatWithTools: (baseUrl, messages, model, projectRoot, options) => {
      const id = Math.random().toString(36).slice(2);
      electron.ipcRenderer.send("lmstudio:chat_with_tools", id, baseUrl, messages, model, projectRoot, options);
      return id;
    },
    abortChat: (id) => electron.ipcRenderer.send("lmstudio:abort", id),
    onChatChunk: (callback) => {
      electron.ipcRenderer.on("lmstudio:chunk", (_e, data) => callback(data));
    },
    onChatEnd: (callback) => {
      electron.ipcRenderer.on("lmstudio:end", (_e, data) => callback(data));
    },
    onChatError: (callback) => {
      electron.ipcRenderer.on("lmstudio:error", (_e, data) => callback(data));
    },
    onToolStart: (callback) => {
      electron.ipcRenderer.on("lmstudio:tool_start", (_e, data) => callback(data));
    },
    onToolCall: (callback) => {
      electron.ipcRenderer.on("lmstudio:tool_call", (_e, data) => callback(data));
    },
    onToolResult: (callback) => {
      electron.ipcRenderer.on("lmstudio:tool_result", (_e, data) => callback(data));
    }
  },
  conversations: {
    create: (data) => electron.ipcRenderer.invoke("conversation:create", data),
    getByProject: (projectId) => electron.ipcRenderer.invoke("conversation:getByProject", projectId),
    getById: (id) => electron.ipcRenderer.invoke("conversation:getById", id),
    update: (id, data) => electron.ipcRenderer.invoke("conversation:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("conversation:delete", id)
  },
  messages: {
    add: (data) => electron.ipcRenderer.invoke("message:add", data),
    getByConversation: (conversationId) => electron.ipcRenderer.invoke("message:getByConversation", conversationId),
    delete: (id) => electron.ipcRenderer.invoke("message:delete", id)
  },
  agents: {
    create: (agent) => electron.ipcRenderer.invoke("agent:create", agent),
    getAll: () => electron.ipcRenderer.invoke("agent:getAll"),
    getById: (id) => electron.ipcRenderer.invoke("agent:getById", id),
    update: (id, data) => electron.ipcRenderer.invoke("agent:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("agent:delete", id)
  },
  projects: {
    create: (project) => electron.ipcRenderer.invoke("project:create", project),
    getAll: () => electron.ipcRenderer.invoke("project:getAll"),
    getById: (id) => electron.ipcRenderer.invoke("project:getById", id),
    update: (id, data) => electron.ipcRenderer.invoke("project:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("project:delete", id)
  }
});
