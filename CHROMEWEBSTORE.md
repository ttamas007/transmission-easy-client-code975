# Chrome Web Store - Transmission Easy Client code975

Last updated: 2026-11-27

## Store listing

**Name:** Transmission Easy Client code975

**Short description:** The code975 fork of mthcore Transmission Easy Client, maintained by ttamas007.

**Category:** Productivity

**Primary language:** English

**Single purpose:** Manage a user-configured Transmission server from the browser.

**Detailed description draft:**

Manage your Transmission server from Chrome. Add torrents, monitor transfers,
adjust priorities and limits, and organize files and destinations without
leaving your browser.

The interface supports English and Hungarian. Tracker-based seed-time rules,
notifications, dark mode and optional settings backup help you customize your
workflow.

Enter your Transmission server address in the extension settings. Use HTTPS
and authentication when available. Designed for Transmission 2.94, 3.x and
4.0–4.1, including 4.1.4, the latest upstream stable release as of November 27,
2026. Available features depend on the server version. Basic read-only checks
were also performed against a live Transmission 4.1.4 server; not every
feature has been tested on it.

Backups can contain your server address and credentials. Review the privacy
policy before enabling cloud backup.

Support: https://github.com/ttamas007/transmission-easy-client-code975/issues

## Changes since version 3.4.4

Version 3.5.2

- New distinctive extension icon, with enlarged artwork in the toolbar.
- Per-torrent transfer and peer limits, with confirmation after saving.
- URL and magnet additions can select start mode and bandwidth priority;
  supported servers also allow labels.
- Version-aware controls explain unavailable features. Server settings can
  check the latest upstream Transmission release.
- Designed for Transmission 2.94, 3.x and 4.0–4.1, including 4.1.4, with
  basic read-only checks on a live 4.1.4 server; available features vary by
  server version.
- More compact settings, with Hungarian and English help and verified defaults
  for supported Transmission versions.
- Cloud backup saves current extension settings, including defaults; restore
  help explains credentials and the safety reset for seed-time rules.

## Graphics and assets

- Store icon: `src/assets/icons/icon_128.png` (128 x 128 PNG).
- Existing demonstration screenshots in the parent folder should be reviewed
  and refreshed for the current icon and settings before submission.
- At least one current screenshot, 1280 x 800 or 640 x 400, is required.

## Permissions justification

| Permission | Purpose |
| --- | --- |
| `storage` | Saves connection settings, preferences and operational state; enables optional cloud backup. |
| `notifications` | Displays download completion and operational error notices. |
| `contextMenus` | Adds user-selected torrent and magnet links to Transmission. |
| `scripting` | Runs the bundled helper in a selected page to retrieve a requested torrent file. |
| `alarms` | Schedules background checks, including enabled tracker seed-time rules. |
| `declarativeNetRequestWithHostAccess` | Applies authentication headers to configured Transmission endpoints when authentication is enabled. |
| `http://*/*`, `https://*/*` | Connects to the user's configured Transmission server, retrieves torrent resources selected by the user, and checks the latest official release on GitHub. Destinations are not known in advance. |

## Privacy and data use

The extension handles server addresses, optional usernames and passwords,
preferences, torrent and tracker details, and links or files selected by the
user. It communicates with the configured server and selected sites. Opening
server settings requests the latest release from GitHub; GitHub can see the
requester's IP address. If the user saves a cloud backup and enables Chrome
Sync, Google may synchronize settings, including credentials. The extension
adds no encryption of its own to stored backups.

The publisher must review and complete the developer dashboard's data-use
disclosures and certifications against the actual behavior and policy.

**Privacy policy URL:**
https://github.com/ttamas007/transmission-easy-client-code975/blob/main/privacy.md

**Support URL:**
https://github.com/ttamas007/transmission-easy-client-code975/issues

**Publisher contact email and distribution visibility:** Set by the publisher
in the developer dashboard.

## Version history

| Version | Date | Changes | Status |
| --- | --- | --- | --- |
| 3.5.2 | 2026-11-27 | Enlarged toolbar artwork and changes listed above; English and Hungarian package locales. | Draft |
| 3.5.1 | 2026-11-27 | Complete extension-settings backup; English and Hungarian package locales. | Draft |

## Submission checks

- Confirm the uploaded version is newer than the existing store package.
- Review current screenshots, permissions, privacy disclosures and contact details.
- Complete further live testing, including changes to a designated test torrent;
  basic read-only checks do not establish compatibility with every feature or
  server or guarantee store approval.
- Upload the ZIP on the existing item's Package page. Saving a draft does not
  submit it for review.
