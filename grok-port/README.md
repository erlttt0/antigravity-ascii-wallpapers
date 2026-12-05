# ASCII Wallpapers for Grok Bot (port)

An unofficial port of the [Antigravity ASCII Wallpapers mod](../README.md) to the
Grok Bot desktop app. It renders the same live, animated ASCII scenes behind the
Grok Bot UI, with the same picker and controls.

This port is community work and is not affiliated with or endorsed by either app.

## What it includes

- The 50 scene renderers and theme picker.
- The **Bot Character** theme: the active bot's profile picture is sampled and
  drawn as an ASCII portrait, tinted with the bot's main colour.
- Whole-app theming or wallpaper-only mode.
- Pause, intensity, glyph style, grid density, blur and theme-app controls.
- **Ctrl+Alt+W** to open the theme panel.

## Requirements

- Windows, macOS or Linux with Grok Bot installed.
- Node.js 18 or newer.

## Install

1. Close Grok Bot completely, including the tray icon.
2. From the repository root, run:

   ```powershell
   node grok-port/manage-grok-wallpapers.cjs install
   ```

   Pass the app or `app.asar` path as the next argument if Grok Bot is in a
   non-standard location.

3. Reopen Grok Bot and press **Ctrl+Alt+W** (or click the theme button).

Check the current state without changing anything:

```powershell
node grok-port/manage-grok-wallpapers.cjs status
```

Verify the rebuilt archive before installing:

```powershell
node grok-port/manage-grok-wallpapers.cjs verify
```

## Uninstall

Close Grok Bot, then:

```powershell
node grok-port/manage-grok-wallpapers.cjs restore
```

The original archive is kept next to the app as
`app.asar.ascii-wallpapers.backup`.

## Notes

- A Grok Bot update replaces `app.asar`, which removes the mod. Re-run the install
  command after an update.
- Newer Grok Bot builds can re-enable Electron's
  `EnableEmbeddedAsarIntegrityValidation` fuse. A patched archive will not launch
  while that fuse is on; re-run the installer, which reports and can disable it
  (`--disable-fuse`).
- The installer refuses builds it cannot parse or patch and keeps a backup.

## Files

| File | Purpose |
| --- | --- |
| `grok-wallpapers.js` | Theme picker UI, wallpaper canvas, resize handling and theming for Grok Bot |
| `wallpaper-scenes.js` | The 50 scene renderers plus the Bot Character portrait |
| `grok-main-patch.js` | Main-process bridge for the native Windows title bar |
| `manage-grok-wallpapers.cjs` | Install, verify, status and restore |
| `version.json` | Port version |

## License

MIT. Based on [antigravity-ascii-wallpapers](https://github.com/erlttt0/antigravity-ascii-wallpapers) by erlttt0.
