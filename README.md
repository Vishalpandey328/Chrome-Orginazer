# Chrome Tab Manager — V6 Organization Settings

A Chrome extension dashboard to review, manage, organize, and safely clean up your open tabs.

## Features

- View open tabs and duplicate-tab groups in a dashboard.
- Search, filter, and sort tab lists.
- Review dashboard KPIs and duplicate groups.
- Protect tabs from cleanup actions.
- Close duplicate tabs while keeping the selected/original tab.
- Export tab information to CSV.
- Save and restore a tab session.
- Organize tabs by website/domain.
- Smart window organizer:
  - Creates separate windows for website categories with multiple tabs.
  - Combines single-tab categories into one shared window to avoid creating many small windows.
- Arrange duplicate copies side-by-side in separate windows.

## Important safety note

The organization actions can move tabs between Chrome windows and change your current layout. They are intentionally placed inside **Settings** and require confirmation before running.

## Install the extension

1. Download and extract `Chrome_Tab_Manager_V6_Organization_Settings.zip`.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked**.
5. Select the extracted `Chrome_Tab_Manager_V6_Organization_Settings` folder — the folder containing `manifest.json`.
6. Open the extension dashboard and review the available features.

## Using the organization tools

1. Open the extension dashboard.
2. Click **Settings**.
3. Choose one of the organization actions:
   - **Group by website**
   - **Smart window organizer**
   - **Arrange duplicate copies side-by-side**
4. Read the confirmation prompt carefully and proceed only if you want Chrome to rearrange tabs/windows.

## Before you start

- Save important work in your open tabs.
- If you have a carefully arranged Chrome session, save/backup your session or keep a copy of your previous extension version before trying organization actions.
- Chrome may behave differently with pinned tabs, browser-managed pages, or tabs that cannot be moved.

## Project files

- `manifest.json` — Chrome extension configuration and permissions.
- `background.js` — extension background logic.
- `dashboard.html` — dashboard structure.
- `dashboard.js` — dashboard behavior and tab-management actions.
- `style.css` — dashboard styling.

## Troubleshooting

- If Chrome does not load the extension, confirm that Developer mode is enabled and that you selected the folder containing `manifest.json`.
- After updating files, return to `chrome://extensions/` and click the extension's **Reload** button.
- If the dashboard does not reflect current tabs, refresh/reopen the dashboard and check that Chrome permissions are granted.

## Disclaimer

This is a locally loaded Chrome extension. Tab/window organization actions modify your live browser layout. Review confirmation prompts before running them.
