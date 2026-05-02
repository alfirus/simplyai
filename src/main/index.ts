import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { initDB } from './db/schema'
import { registerFileHandlers } from './ipc/fileManager'
import { registerLMStudioHandlers } from './ipc/lmStudio'
import { registerConversationHandlers } from './ipc/conversations'
import { registerAgentHandlers } from './ipc/agents'
import { registerProjectHandlers } from './ipc/projects'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL!)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

app.whenReady().then(async () => {
  await initDB()
  registerFileHandlers()
  registerLMStudioHandlers()
  registerConversationHandlers()
  registerAgentHandlers()
  registerProjectHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
