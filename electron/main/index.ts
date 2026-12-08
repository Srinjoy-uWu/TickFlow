import { app, BrowserWindow, ipcMain, shell, Tray, Menu, globalShortcut, screen } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import { registerTaskIpcHandlers } from './ipc/tasks.ipc'
import { registerListIpcHandlers } from './ipc/lists.ipc'
import { registerHabitIpcHandlers } from './ipc/habits.ipc'
import { registerPomodoroIpcHandlers } from './ipc/pomodoro.ipc'
import {
  registerSettingsIpcHandlers,
  getStoredPreferences,
  getWidgetBounds,
  saveWidgetBounds,
} from './ipc/settings.ipc'
import { registerAIIpcHandlers } from './ipc/ai.ipc'
import { clampWidgetBounds } from '../../src/lib/widgetUtils'

// Enforce single-instance lock so duplicate launches focus the existing window
const gotSingleInstanceLock = app.requestSingleInstanceLock()
if (!gotSingleInstanceLock) {
  app.quit()
}

// Keep a global reference so the window is not garbage collected
let mainWindow: BrowserWindow | null = null
let pomodoroWidgetWindow: BrowserWindow | null = null
let tasksWidgetWindow: BrowserWindow | null = null
let tray: Tray | null = null
let isQuitting = false

function loadRendererRoute(win: BrowserWindow, hashRoute?: string) {
  if (process.env.VITE_DEV_SERVER_URL) {
    const url = hashRoute
      ? `${process.env.VITE_DEV_SERVER_URL}#/${hashRoute}`
      : process.env.VITE_DEV_SERVER_URL
    win.loadURL(url)
  } else {
    win.loadFile(
      join(__dirname, '../../dist/index.html'),
      hashRoute ? { hash: hashRoute } : undefined
    )
  }
}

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
  loadRendererRoute(mainWindow)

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
    {
      label: 'Pomodoro Mini Widget',
      click: () => openPomodoroWidget(),
    },
    {
      label: 'Desktop Tasks Widget',
      click: () => openTasksWidget(),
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

function attachWidgetBoundsPersistence(win: BrowserWindow, widgetId: 'pomodoro' | 'tasks') {
  let saveTimer: NodeJS.Timeout | null = null
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      if (!win.isDestroyed()) {
        saveWidgetBounds(widgetId, win.getBounds())
      }
    }, 250)
  }
  win.on('move', scheduleSave)
  win.on('resize', scheduleSave)
}

function openPomodoroWidget() {
  if (pomodoroWidgetWindow && !pomodoroWidgetWindow.isDestroyed()) {
    pomodoroWidgetWindow.show()
    pomodoroWidgetWindow.focus()
    return
  }

  const workArea = screen.getPrimaryDisplay().workArea
  const bounds = clampWidgetBounds(getWidgetBounds('pomodoro'), workArea, {
    width: 296,
    height: 162,
    minWidth: 280,
    minHeight: 150,
  })

  pomodoroWidgetWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#1E1E1E',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  attachWidgetBoundsPersistence(pomodoroWidgetWindow, 'pomodoro')

  pomodoroWidgetWindow.once('ready-to-show', () => {
    pomodoroWidgetWindow?.show()
  })

  pomodoroWidgetWindow.on('closed', () => {
    pomodoroWidgetWindow = null
  })

  loadRendererRoute(pomodoroWidgetWindow, 'widget/pomodoro')
}

function openTasksWidget() {
  if (tasksWidgetWindow && !tasksWidgetWindow.isDestroyed()) {
    tasksWidgetWindow.show()
    tasksWidgetWindow.focus()
    return
  }

  const workArea = screen.getPrimaryDisplay().workArea
  const bounds = clampWidgetBounds(getWidgetBounds('tasks'), workArea, {
    width: 330,
    height: 440,
    minWidth: 260,
    minHeight: 280,
  })

  tasksWidgetWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    minWidth: 260,
    minHeight: 280,
    frame: false,
    alwaysOnTop: false,
    skipTaskbar: true,
    backgroundColor: '#1E1E1E',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  attachWidgetBoundsPersistence(tasksWidgetWindow, 'tasks')

  tasksWidgetWindow.once('ready-to-show', () => {
    tasksWidgetWindow?.show()
  })

  tasksWidgetWindow.on('closed', () => {
    tasksWidgetWindow = null
  })

  loadRendererRoute(tasksWidgetWindow, 'widget/tasks')
}

// ─────────────────────────────────────────────────────────────────────────────
// Window & Widget IPC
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

  ipcMain.handle('widget:openPomodoro', () => openPomodoroWidget())
  ipcMain.handle('widget:openTasks', () => openTasksWidget())

  ipcMain.on('widget:closeCurrent', (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  ipcMain.handle('widget:setAlwaysOnTop', (event, pinned: boolean) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) {
      win.setAlwaysOnTop(pinned)
      return win.isAlwaysOnTop()
    }
    return false
  })

  ipcMain.handle('widget:setOpacity', (event, opacity: number) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) {
      const clamped = Math.max(0.4, Math.min(1, opacity))
      win.setOpacity(clamped)
      return clamped
    }
    return 1
  })

  ipcMain.on('widget:focusMain', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  ipcMain.on('tasks:changed', (event) => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (win.webContents.id !== event.sender.id && !win.isDestroyed()) {
        win.webContents.send('tasks-updated')
      }
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// App lifecycle
// ─────────────────────────────────────────────────────────────────────────────

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  }
})

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) return
  app.setAppUserModelId('com.tickflow.app')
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
