# ASCII Wallpapers for Antigravity

Live, animated backgrounds for the [Antigravity](https://antigravity.google) desktop app, drawn entirely in text characters. 50 themes, a searchable sidebar picker, and nothing leaves your machine.

**[Watch the demo and see the themes →](https://mix4o445.github.io/antigravity-ascii-wallpapers/)**

![Jellyfish theme with the picker open](assets/picker.jpg)

> Unofficial community mod. Not affiliated with or endorsed by Google. It patches your local copy of the app (with a verified backup), so use it at your own risk.

## Features

- **50 live themes**: 22 light and 28 dark. Cloud Drift, Aurora, Honu Lagoon, Koi Pond, Jellyfish, Paper Boats, Sakura, Fireflies, Moonlit, Ember Dunes, Night Rain, Snowfall, Sky Lanterns, Windy Meadow, Spiral Galaxy, Bamboo Grove, Digital Rain, Morning Tide, Autumn Leaves, Alpine Dawn, Retro Sunset, Lava Lamp, Starry Catnap, Supercell, Black Smokers, Candlelight, Neon Alley, Black Hole, Volcano, Swirling Night, Radar Scope, Ice Giant, Kelp Forest, Signal Glitch, Peacock Feathers, Blueprint, Stained Glass, Ink Wash, Ice Cave, Hot Air Balloons, Coral Reef, Pop Art, Paper Cranes, Matcha, Desert Oasis, Lavender Fields, Windmills, Island Palms, Moire and Zen Garden.
- **Sidebar picker**: themes open in a panel docked to the right, with live previews, names, search, a Light/Dark filter and Shuffle. Arrow keys move through the grid.
- **Whole-app theming (or wallpaper-only)**: the sidebar, menus, composer, title bar and window controls are recolored to match each scene, or uncheck **Adjust → Theme app** to keep Antigravity's stock UI chrome.
- **Three ways to open or switch**: click **Themes** in the top right, press **Ctrl+Alt+W** (or **Cmd+Option+W** on macOS), or type `/theme` in the composer (including direct commands like `/theme catnap`, `/theme random` or `/theme off`).
- **Controls**: Pause freezes the animation, Adjust sets intensity, glyph style (**ASCII**, **Braille**, **Blocks**, **Katakana**) and grid density (**Fine**, **Normal**, **Chunky**), and Off restores the stock look instantly.
- **Reacts to your agents**: the scene speeds up and brightens while agents are running, with scene-specific touches (Catnap's ear twitches and tail swishes, Digital Rain adds streams, Aurora flares, Koi and Fireflies liven up). When an agent finishes, a ripple spreads out from the composer. If the window was hidden at the time, the ripple plays when you come back. Turn it off under **Adjust → React to agents**.
- **Model quota on screen**: a small bar in the title bar shows your lowest remaining model quota. Click it to see every model with its percentage and time until reset. It refreshes every minute and after each agent finishes. Turn it off under **Adjust → Show quota**.
- **Stays out of the way**: the background sits behind your text and the composer stays fully interactive. Rendering pauses while the window is hidden, and reduced-motion settings are respected.
- **Private**: no network requests leave your machine. The quota bar only asks Antigravity's own local server (`127.0.0.1`), the same way the app does. Your pick is saved locally in `%APPDATA%\Antigravity\ascii-wallpapers-preferences.json` on Windows, `~/Library/Application Support/Antigravity/ascii-wallpapers-preferences.json` on macOS, or `~/.config/Antigravity/ascii-wallpapers-preferences.json` on Linux.

| | | |
|---|---|---|
| ![Aurora](assets/aurora.jpg) | ![Ember Dunes](assets/dunes.jpg) | ![Koi Pond](assets/koi.jpg) |
| ![Sakura](assets/sakura.jpg) | ![Night Rain](assets/rain.jpg) | ![Retro Sunset](assets/retro.jpg) |

## Requirements

- Linux, macOS, or Windows, with Antigravity installed in a default location (`/opt/Antigravity` or `/usr/share/antigravity` on Linux, `/Applications/Antigravity.app` on macOS, `%LOCALAPPDATA%\Programs\antigravity` or `%ProgramFiles%\Antigravity` on Windows), or passed as an argument / `ANTIGRAVITY_APP_PATH`.
- [Node.js](https://nodejs.org) 18 or newer.

On macOS, the installer verifies your Google-signed app and builds a locally signed copy at `~/Applications/Antigravity Wallpapers.app`. Open that copy to use the wallpapers. If an earlier installer caused a “damaged” warning in the original app, follow [Uninstall](#uninstall) before installing the copy.

Versions **2.29.0** and **2.28.2** were inspected by hand. Other versions are checked automatically before anything is changed (see [Safety checks](#safety-checks)), and the installer refuses any build that fails them.

## Install

### Quick install (recommended)

Close Antigravity completely, then run one command in Terminal (macOS / Linux) or PowerShell (Windows):

**macOS & Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash
```
Linux installs may require administrator privileges in `/opt`. Install the macOS copy as your regular user.

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex
```

On macOS, quit the original app and open **Antigravity Wallpapers** from your user Applications folder.

```bash
open ~/Applications/"Antigravity Wallpapers.app"
```

On Linux and Windows, reopen Antigravity. Click **Themes**, or press **Cmd+Option+W** on macOS or **Ctrl+Alt+W** elsewhere.

Check status on macOS or Linux.
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- status
```

Verify the archive rebuild without modifying the app.
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- verify
```

### Manual install (from local clone or ZIP)

1. Download this repository (**Code → Download ZIP**) and extract it.
2. Close Antigravity completely.
3. Open Terminal (Linux or macOS) or PowerShell (Windows) in the extracted folder and run:

   **Linux / macOS:**
   ```bash
   node manage-wallpapers.cjs install
   ```
   You can also run `bash install.sh`. Linux installs in `/opt` may need `sudo`.

   **Windows:**
   ```powershell
   node .\manage-wallpapers.cjs install
   ```

   *(Optional)* If Antigravity is installed in a non-standard location, pass the path directly:
   ```bash
   node manage-wallpapers.cjs install /path/to/Antigravity.app
   ```

4. Open **Antigravity Wallpapers** on macOS, or reopen Antigravity on Linux and Windows. Click **Themes**.

To check that the archive rebuild works without changing anything, run `node manage-wallpapers.cjs verify` first. `node manage-wallpapers.cjs status` shows the detected app version, whether wallpapers are installed, and whether the build can be patched.

## After an Antigravity update

After updating the original Antigravity app, close it and rerun the install command. On macOS, quit **Antigravity Wallpapers** too so the installer can rebuild the copy.

```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash
```

On Linux and Windows, the installer keeps the old build's backup next to the new one as `app.asar.ascii-wallpapers.backup.<old version>-<timestamp>`. You can delete that file once the new version works.

## Uninstall

Close Antigravity completely, then run:

**macOS & Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.sh | bash -s -- uninstall
```

**Windows (PowerShell):**
```powershell
$env:ASCII_WALLPAPERS_ACTION = "uninstall"; irm https://raw.githubusercontent.com/erlttt0/antigravity-ascii-wallpapers/main/install.ps1 | iex
```

Or from a local folder, run `node manage-wallpapers.cjs uninstall`. On Linux and Windows, uninstall checks the backup's hash before restoring it and refuses to overwrite a newer app version.

On macOS, quit **Antigravity Wallpapers** before uninstalling the copy. If an older installer patched the original app directly, uninstall restores the original archive, removes the installer files from its bundle, and verifies the signature. If the backup is missing or verification fails, replace the app with a [fresh download from Google](https://antigravity.google/download).

## Safety checks

Before patching a build that wasn't inspected by hand, the installer requires all of the following and changes nothing if any fails:

- `package.json` names the app as Antigravity, with `dist/main.js` as its entry point.
- `dist/preload.js` and `dist/main.js` are packed in the archive and don't already contain the mod.
- The patched `dist/preload.js` and `dist/main.js` compile. This catches syntax or name clashes with the new app code.
- Electron's `EnableEmbeddedAsarIntegrityValidation` fuse is off. On macOS an unreadable fuse blocks installation; on Linux and Windows it produces a warning. If the fuse is on, an edited archive would stop the app from launching.

It also prints a note if an optional hook is missing. In that case only that feature stops working: saved preferences, title bar colors, or agent reactivity.

## How it works

The installer appends the wallpaper scripts to Antigravity's `dist/preload.js` and `dist/main.js` inside `app.asar`, rebuilds the archive, and updates every integrity hash. It then re-verifies every packed file before replacing the archive. It runs through the app's existing isolated preload: Node integration and context isolation stay as shipped.

Agent reactivity uses the running-agent count that Antigravity already sends from the page to the main process for its tray menu (`agent:update-active-count`). The preload watches that call as it passes through. It doesn't read the page or your conversations.

| File | Purpose |
|---|---|
| `wallpaper-scenes.js` | The 50 scene renderers |
| `ascii-wallpapers.js` | Theme definitions, picker UI and app recoloring |
| `wallpapers-main.js` | Saves your preferences in the main process |
| `manage-wallpapers.cjs` | Install, verify, status and restore |

## License

MIT. See [LICENSE](LICENSE).
