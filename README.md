# 🗂️ Tab Control

![Tab Control banner](images/banner.svg)

A free browser extension that helps you find, organize, protect and clean up your open tabs from one dashboard.

## 🖼️ Preview

![Dashboard with sample tabs](images/dashboard.png)

*Shown with sample tabs.*

## ✨ Features

- 📊 **Dashboard:** totals for open tabs, duplicate links, protected tabs and windows.
- 🏷️ **Automatic categories:** Google Sheets, Docs, Slides, Forms and Drive, PDF files, Gmail, YouTube, GitHub, LinkedIn, ChatGPT and Google Colab. Any other site with 2 or more tabs gets its own category; the rest are under "Other links".
- 🔍 **Search, filter and sort** your tabs, grouped by identical address or listed one by one.
- 🧹 **Duplicate cleanup:** closes extra copies after you confirm.
- 🛡️ **Protected tabs:** skipped during duplicate cleanup.
- 💾 **Sessions:** save your open tab addresses and restore them later.
- 📤 **CSV export** of your tab list.
- 🪟 **Window organizer** (under Settings): group tabs by website or category, or place duplicates together.

## 📈 How it works

```mermaid
flowchart TD
    A([🖱️ Click the extension icon]) --> B[📊 Dashboard opens]
    B --> C[🔍 Scan open tabs]
    C --> D[🏷️ Sort into categories]
    C --> E[⧉ Find duplicate links]
    D --> F[👀 Open, protect or close tabs]
    E --> G{✅ Confirm cleanup?}
    G -- Yes --> H[🧹 Close extra copies, skip protected tabs]
    G -- No --> I[Keep all tabs]
```

## 🚀 Installation

```mermaid
flowchart TD
    A([📥 Download the ZIP]) --> B[📂 Unzip it]
    B --> C[🌐 Open chrome://extensions]
    C --> D[🛠️ Turn on Developer mode]
    D --> E[➕ Click Load unpacked]
    E --> F[📁 Select the folder with manifest.json]
    F --> G([🎉 Ready to use])
```

To list PDF files stored on your computer, you may need to turn on **Allow access to file URLs** in the extension's details.

## 🖱️ How to use

```mermaid
flowchart TD
    A([🧩 Click the extension icon]) --> B{🤔 What do you want?}
    B -- Find a tab --> C[🔍 Search or pick a category] --> D[👀 Click Open]
    B -- Keep a tab safe --> E[🛡️ Click Protect]
    B -- Remove duplicates --> F[🧹 Close duplicate copies] --> G[✅ Confirm]
    B -- Save for later --> H[💾 Save session] --> I[♻️ Restore]
```

> 💡 **Tip:** click **Save session** before a big cleanup. Saving again replaces the earlier session.

## 🔒 Privacy

The extension reads the titles and addresses of your open tabs to build the dashboard. Protected addresses and your saved session are stored in your browser. The code sends no tab data to any server.

## 🔑 Permissions

| Permission | Why it is needed |
|---|---|
| `tabs` | Read, open, move and close tabs |
| `storage` | Remember protected tabs and the saved session |

## 📁 Project files

| File | Purpose |
|---|---|
| `manifest.json` | Extension settings |
| `background.js` | Opens the dashboard when the icon is clicked |
| `dashboard.html` | Dashboard layout |
| `style.css` | Design |
| `dashboard.js` | Features and logic |
