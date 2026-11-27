# Transmission Easy Client code975

A browser extension that adds a Transmission WebUI directly in your web browser. Manage your torrents without leaving your browser.

> Based on [mthcore/Transmission-Easy-Client](https://github.com/mthcore/Transmission-Easy-Client)
> v3.4.0, itself forked from [Feverqwe/Transmission](https://github.com/Feverqwe/Transmission).

## This fork

This version is a fork of **mthcore's Transmission Easy Client v3.4.0**,
maintained by [ttamas007](https://github.com/ttamas007).
It targets unpacked installation in modern Chrome. The current extension version
is **3.5.2** (development), named **Transmission Easy Client code975** to distinguish this fork.

- Hungarian/English UI selector in **Options > Main > Language**, Hungarian by default.
- Designed for Transmission 2.94, 3.x and 4.0–4.1, including 4.1.4
  (the latest upstream stable release as of November 27, 2026). Basic read-only
  checks were performed against a live 4.1.4 server; not every feature was
  tested on it.
- Localized common torrent errors, preserving paths, error codes and unknown server messages.
- Independent, opt-in tracker seed-time rules with editable hours, exclusions and stop-only behavior.
- Destination selection from the daemon's default directory and existing torrent directories.
- Destination free-space tooltips, colorful toolbar icons and clearer light/dark panels.
- Footer tracker summaries, paused previews/filtering, dated daemon-session counters and speed-menu hints.
- Frontend script-path validation with explicit save/read-back confirmation.
- Empty script-path fields show an example only; the example is not saved or
  run unless the user enters and applies a path.
- Hungarian/English help for network settings, speed scheduling and all three script events.
- Compact settings with help available by hovering, focusing or selecting the
  question-mark buttons; essential warnings and input guidance stay visible.
- Settings help distinguishes extension defaults from verified upstream daemon
  defaults for Transmission 2.94, 3.00, 4.0.0–4.0.6 and 4.1.0–4.1.4. Other daemon versions are
  reported as unknown; custom packages and configuration can override defaults.
- Opening server settings checks GitHub for the latest upstream stable release.
  The request sends no server information or credentials, but GitHub sees the
  requester's IP address. This version comparison does not account for fixes
  backported by a distribution or container image.
- SSL and authentication default to OFF; enable them when your server requires them.
  Existing saved connection settings are not overwritten.
- Server options show which existing version-dependent features are available
  and which require a newer Transmission version. If the connection or RPC
  version cannot be checked, availability is reported as unknown.
- Unsupported version-dependent controls remain visible and disabled with the
  required Transmission version; an unverified connection is reported as
  unknown rather than recommending an upgrade. Compatibility is rechecked
  after a connection failure or a changed daemon session token.
- Torrent details include per-torrent speed and peer limits and whether global
  speed limits apply. Speed values are in decimal kB/s; the editor supports
  0–2,147,483 kB/s and 0–65,535 peers for compatibility with older daemons.
  Saving is confirmed by reading the values back from the server.

The tracker seed-time feature uses Transmission's `secondsSeeding`, not elapsed
time since adding a torrent. Browser uptime is required; checks are not exact-time
guarantees. Mixed-host tracker lists are conservatively excluded.

Cloud backup saves current persistent extension settings including defaults, not
Transmission settings or torrents. It uses `chrome.storage.sync` and can include
server addresses and passwords without additional extension-side encryption.
Do not publish backups. Loading a cloud backup fills the text field; restore it
separately. Seed-time rules are restored disabled with existing-torrent inclusion
off. After a server upgrade, features follow the server's reported RPC version.

See the [Privacy Policy](privacy.md) for data handling, permissions, optional
Chrome synchronization, security limitations and deletion controls.

Validation: the earlier full regression run passed 583 tests across 46 files.
Version 3.4.4 passed 44 focused connection and authentication tests, TypeScript
and scoped lint checks, and a production build. These do not replace testing
against a real daemon.

### Chrome installation and updates

1. Download the Chrome ZIP from [Releases](https://github.com/ttamas007/transmission-easy-client-code975/releases).
2. Extract it into a permanent directory.
3. Open `chrome://extensions`, enable **Developer mode**, select **Load unpacked**,
   and choose the directory directly containing `manifest.json`.
4. Configure your Transmission connection in the extension options.

For updates, replace the files in the same directory, click **Reload** on the
extension's card, and reopen the popup. Do not remove/reinstall the extension if
you want to retain its stored settings. This installation has no automatic updates.

## Features

- Add torrents via URL, magnet links, or torrent files
- URL/magnet additions can choose the start mode and bandwidth priority, and add
  labels on Transmission 4.0 or later. Defaults leave the server's settings intact.
- Context menu integration for quick torrent adding
- Real-time torrent status monitoring
- Speed graphs and statistics
- File priority management
- Label/category organization
- Multiple download directories support
- Notifications on download completion
- Alternative speed limits (turtle mode)
- Cloud settings sync
- **Dark mode** with system preference detection
- **Search/filter** torrents by name
- **Keyboard shortcuts** for power users
- **Transmission 4.x support** - sequential download toggle, daemon version display, file count/content type in torrent details, while staying fully compatible with older 2.x/3.x daemons
- **Torrent Details dialog** with tabbed info, tracker management, and per-torrent seed and transfer limits
- Secure Web UI login (no credentials in the URL) and hardened backup/restore

## Supported Browsers

- Google Chrome (101+)
- Mozilla Firefox (140+)
- Opera

## Supported Languages

This fork's application UI and packaged Chrome locale catalogs support
**Hungarian and English**. Historical translation catalogs remain in the
source tree but are not included in the extension package.

## Installation

### From Source

Requires Node.js 22.22+, 24.15+, or 26+ (an Active or Maintenance LTS line).

```bash
# Clone the repository
git clone https://github.com/ttamas007/transmission-easy-client-code975.git
cd transmission-easy-client-code975

# Install dependencies
npm ci

# Build and package Chrome
npm run build
npm run _compress -- --BROWSER chrome
```

The built extension will be in the `./dist` folder.

### Build Commands

| Command                  | Description                        |
| ------------------------ | ---------------------------------- |
| `npm run build`          | Build for Chrome (production)      |
| `npm run build:firefox`  | Build for Firefox (production)     |
| `npm run build:opera`    | Build for Opera (production)       |
| `npm run watch`          | Build for Chrome with watch mode   |
| `npm run watch:firefox`  | Build for Firefox with watch mode  |
| `npm run release`        | Build and package for all browsers |

## Configuration

1. Click on the extension icon and go to **Options**
2. Configure your Transmission server:
   - **IP Address**: Your Transmission server address
   - **Port**: RPC port (default: 9091)
   - **Path**: RPC path (default: /transmission/rpc)
   - **Username/Password**: If authentication is enabled
   - **Use SSL**: Enable for HTTPS connections

### Server-side scripts

**Options > Server** explains network settings, the alternative-speed schedule,
and the three script events in the selected Hungarian/English language.
Scripts run on the Transmission server, not in Chrome.

For Linux/Docker, enter an absolute script-file path as seen inside the container.
The path field rejects empty, relative, quoted or Windows paths, control
characters, surrounding whitespace and paths ending in `/`. Spaces inside a
filename are allowed; no `.sh` extension is required.

**Apply** saves the setting and compares the value read back from Transmission.
Errors and mismatches are displayed, with retry available. This confirms only the
stored setting: Transmission RPC cannot verify that the file exists or is
executable. No script is executed for validation, no filesystem is inspected,
and no server-side helper is required. Existing script switches are not enabled
or changed automatically.

## Usage

- **Popup**: Click the extension icon to view and manage torrents
- **Context Menu**: Right-click on any torrent/magnet link to add it
- **Drag & Drop**: Drag torrent files onto the popup
- **Search**: Click the magnifying glass icon to filter torrents by name

## Keyboard Shortcuts

| Shortcut | Action |
| -------- | ------ |
| `R` | Refresh torrent list |
| `Ctrl+A` | Select/deselect all torrents |
| `Ctrl+O` | Add torrent from file |
| `Ctrl+U` | Add torrent from URL |
| `Ctrl+I` | Show torrent properties |
| `Ctrl+M` | Move selected torrents |
| `F2` | Rename selected torrent |
| `Ctrl+Shift+R` | Start all torrents |
| `Ctrl+Shift+S` | Stop all torrents |
| `Delete` | Remove selected torrents |
| `Enter` | Start/stop selected torrents |
| `Escape` | Close dialogs or file list |

---

## Changelog

> See [RELEASE_NOTES.md](RELEASE_NOTES.md) for the full release history.

### code975 3.4.4 (November 15, 2026)

- Initialize the authentication and SSL switches only after saved connection
  settings load; keep both disabled for a new configuration.
- Changes are saved on Apply. Authentication must be enabled to send the
  configured username and password to a server that requires them.

### code975 3.4.3 (November 14, 2026)

- Added frontend path validation and save/read-back feedback to all three script
  settings, without claiming file existence or execution permissions are checked.
- Added Hungarian/English explanations for peer networking, speed scheduling
  and script events; all 24 catalogs now contain 429 matching keys.
- No server-side helper, script execution or automatic setting changes.

### code975 3.4.2 (November 14, 2026)

- Added About in the torrent toolbar and options menu, with the running version
  and GitHub-linked credits for ttamas007, mthcore and Feverqwe.
- Added Hungarian/English explanations for server-side Transmission scripts.
  Docker paths refer to the container; scripts are never executed by Chrome.

### code975 3.4.1 (November 14, 2026)

- Extension version raised to 3.4.1; name changed to Transmission Easy Client code975.
- Repository renamed to transmission-easy-client-code975; in-app GitHub link updated.
- MIT license copied into every built package automatically.

### Chrome fork 3.4.0-fork.1 (November 14, 2026)

- Hungarian/English UI and common torrent-error translations.
- Tracker seed-time rules, known destination picker and destination free space.
- Richer footer, paused filtering, dated session counters and clearer themes/icons.
- SSL/authentication OFF defaults without changing saved settings.
- Public source and licensed Chrome ZIP; 583 tests and simulated-browser checks.

### Version 3.4.0 (August 2026)

- **Deep audit: three review passes, ~150 verified bug fixes** — see
  [RELEASE_NOTES.md](RELEASE_NOTES.md) for the full list
- **Firefox build repaired** — it declared a background type Firefox never
  supported and could not be installed at all
- **Security** — the Basic-auth header is scoped to the Transmission paths,
  requests are not followed onto private addresses, and the background only
  answers the extension's own pages

### Version 3.3.0 (August 2026)

- **Transmission 4.0-4.2 support**, with 2.x/3.x compatibility kept
- **Sequential download** toggle, daemon version display, file count/content type in torrent details
- **Web UI login fixed** and hardened - credentials injected as a header instead of leaking into the URL
- **Backup/restore hardened**, with validation before repointing the extension at a different server
- Historical locale catalogs were synchronized; the current fork supports
  Hungarian and English.
- Crash fix on the Server settings page, plus numerous correctness and security fixes
- 351 tests (up from 157)

### Version 3.2.0 (February 2026)

- **Torrent Details dialog** with tabbed info (Info, Trackers, Seed Limits)
- **Tracker management** and **per-torrent seed limits**
- **Label filtering**, **resizable columns**, and 17 new server settings

### Version 2.2.2 (Original)

Last version from [Feverqwe/Transmission](https://github.com/Feverqwe/Transmission).

---

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Credits

- Original project by [Feverqwe](https://github.com/Feverqwe)
- Upstream Transmission Easy Client v3.4.0 fork by [mthcore](https://github.com/mthcore)
- This fork maintained by [ttamas007](https://github.com/ttamas007), based on
  [mthcore/Transmission-Easy-Client](https://github.com/mthcore/Transmission-Easy-Client)
