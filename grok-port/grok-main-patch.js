/* Main-process bridge: lets the renderer tint the native Windows title bar overlay. */
;(() => {
  try {
    const { app, ipcMain, BrowserWindow } = require('electron');
    const originals = new WeakMap();
    const winState = win => ({ maximized: win.isMaximized(), fullScreen: win.isFullScreen(), focused: win.isFocused() });
    const sendState = win => { try { if (!win.isDestroyed()) win.webContents.send('grok-ascii-wallpaper:window-state', winState(win)); } catch {} };
    const validColor = c => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(String(c || ''));
    const validSymbol = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));

    ipcMain.on('grok-ascii-wallpaper:titlebar', (event, payload) => {
      try {
        if (process.platform !== 'win32') return;
        const win = BrowserWindow.fromWebContents(event.sender);
        if (!win || win.isDestroyed() || typeof win.setTitleBarOverlay !== 'function') return;
        if (!originals.has(win)) {
          let current = null;
          try { current = win.getTitleBarOverlay(); } catch {}
          originals.set(win, current && validColor(current.color) && validSymbol(current.symbolColor) ? current : null);
        }
        if (payload && payload.reset) {
          const original = originals.get(win);
          if (original) win.setTitleBarOverlay(original);
          else win.setTitleBarOverlay({ color: '#121212', symbolColor: '#ffffff', height: 51 });
          if (process.env.GROK_ASCII_DEBUG) console.log('[ascii-wallpapers] title bar overlay restored');
        } else {
          const color = String(payload && payload.color || '');
          const symbolColor = String(payload && payload.symbolColor || '');
          if (!validColor(color) || !validSymbol(symbolColor)) return;
          const height = Number.isFinite(payload.height) ? Math.max(20, Math.min(80, Math.round(payload.height))) : 0;
          win.setTitleBarOverlay(height ? { color, symbolColor, height } : { color, symbolColor });
          if (process.env.GROK_ASCII_DEBUG) console.log('[ascii-wallpapers] title bar overlay ' + color + ' / ' + symbolColor + ' h=' + (height || 'default'));
        }
        sendState(win);
      } catch (err) {
        if (process.env.GROK_ASCII_DEBUG) console.log('[ascii-wallpapers] title bar error: ' + (err && err.message));
      }
    });

    app.on('browser-window-created', (_event, win) => {
      const update = () => sendState(win);
      win.on('maximize', update);
      win.on('unmaximize', update);
      win.on('enter-full-screen', update);
      win.on('leave-full-screen', update);
      win.on('focus', update);
    });
  } catch {}
})();
