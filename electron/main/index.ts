import { app, BrowserWindow, ipcMain, shell, Tray, Menu, globalShortcut } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { registerTaskIpcHandlers } from './ipc/tasks.ipc'
import { registerListIpcHandlers } from './ipc/lists.ipc'
import { registerHabitIpcHandlers } from './ipc/habits.ipc'
import { registerPomodoroIpcHandlers } from './ipc/pomodoro.ipc'
import { registerSettingsIpcHandlers, getStoredPreferences } from './ipc/settings.ipc'
import { registerAIIpcHandlers } from './ipc/ai.ipc'

// Keep a global reference so the window is not garbage collected
let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,          // Custom title bar
    titleBarStyle: 'hidden',
    backgroundColor: '#191919',
    show: false,           // Show once ready to avoid white flash
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,  // Security: renderer has no direct Node access
      sandbox: false,
    },
  })

  // Show window once the renderer has fully painted
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  // Open external links in the system browser, not inside Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  // Load the app
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../../dist/index.html'))
  }

  // Handle the close button according to the "minimise to tray" setting
  mainWindow.on('close', (event) => {
    const prefs = getStoredPreferences()
    if (!isQuitting && tray && mainWindow && prefs.minimizeToTray) {
      event.preventDefault()
      mainWindow.hide()
    }
  })
}

function createTray() {
  const pngPath = join(__dirname, '../../resources/tray-icon.png')
  const icoPath = join(__dirname, '../../resources/icon.ico')
  const iconPath = existsSync(pngPath) ? pngPath : icoPath
  if (!existsSync(iconPath)) return

  tray = new Tray(iconPath)

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open TickFlow',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
      },
    },
    {
      label: 'Quick Add Task',
      accelerator: 'Ctrl+Shift+N',
      click: () => {
        mainWindow?.show()
        mainWindow?.focus()
        mainWindow?.webContents.send('open-quick-add')
      },
    },
    { type: 'separator' },
    {
      label: 'Quit TickFlow',
      click: () => {
        isQuitting = true
        tray?.destroy()
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)
  tray.setToolTip('TickFlow')

  tray.on('double-click', () => {
    mainWindow?.show()
  })
}

function registerGlobalShortcuts() {
  // Global quick-add shortcut — works even when the app is minimised
  globalShortcut.register('Ctrl+Shift+N', () => {
    if (!mainWindow) return
    mainWindow.show()
    mainWindow.webContents.send('open-quick-add')
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// Window control IPC — the custom title bar needs these
// ─────────────────────────────────────────────────────────────────────────────

function registerWindowControlHandlers() {
  ipcMain.on('window:minimise', () => mainWindow?.minimize())
  ipcMain.on('window:maximise', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })
  ipcMain.on('window:close', () => mainWindow?.close())
}

// ─────────────────────────────────────────────────────────────────────────────
// App lifecycle
// ─────────────────────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  createMainWindow()
  createTray()
  registerGlobalShortcuts()
  registerWindowControlHandlers()
  registerTaskIpcHandlers()
  registerListIpcHandlers()
  registerHabitIpcHandlers()
  registerPomodoroIpcHandlers()
  registerSettingsIpcHandlers()
  registerAIIpcHandlers()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // On macOS, apps remain active until the user quits explicitly
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', () => {
  isQuitting = true
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})
