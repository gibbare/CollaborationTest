# ⚡ Colab — Local Collaborative Workspace

A real-time collaborative workspace that runs entirely on your local machine and is shared via a public tunnel URL.

## Features

- **Rich Text Editor** — TipTap-powered with formatting toolbar, live synced to all collaborators
- **Whiteboard** — Infinite canvas (Excalidraw), real-time co-drawing
- **Chat** — Persistent sidebar chat with @mention highlighting
- **Kanban Board** — Drag-and-drop task management with priorities, assignees, and due dates
- **Presence** — See who's online via colored avatars in the top bar

## Quick Start

### 1. Install dependencies

```bash
cd colab
npm install
cd client && npm install && cd ..
```

### 2. Start in development mode

```bash
npm run dev
```

This starts:
- Express + Socket.io server on **http://localhost:3001**
- Vite dev server on **http://localhost:5173** (auto-proxied to the server)

Open **http://localhost:5173** in your browser.

### 3. Build for production

```bash
npm run build
npm start
```

Open **http://localhost:3001** — the server now serves the built frontend directly.

---

## Sharing with collaborators via a tunnel

### Option A — ngrok

```bash
# Install: https://ngrok.com/download
ngrok http 3001
```

Share the `https://xxxx.ngrok-free.app` URL with collaborators. They open it in a browser and enter their name.

### Option B — Cloudflare Tunnel (no account needed)

```bash
# Install: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
cloudflared tunnel --url http://localhost:3001
```

Share the `https://xxxx.trycloudflare.com` URL.

---

## Project Structure

```
colab/
  server/
    index.js          ← Express + Socket.io server
    db.js             ← SQLite (better-sqlite3) schema and queries
    routes/           ← REST endpoints for documents, tasks, messages
    sockets/          ← Socket.io event handlers
  client/
    src/
      App.tsx         ← Root component, routing between views
      components/
        editor/       ← Document list + TipTap rich-text editor
        whiteboard/   ← Excalidraw wrapper
        chat/         ← ChatSidebar with @mention support
        board/        ← KanbanBoard + KanbanCard with @dnd-kit
        layout/       ← Sidebar, TopBar, JoinModal
        ui/           ← Avatar, Badge, Button
      lib/socket.ts   ← Socket.io client singleton
      types/index.ts
  colab.db            ← Auto-created SQLite database (gitignored)
```

## Socket.io events

| Event | Direction | Description |
|---|---|---|
| `presence:join` | client→server | User joins with their name |
| `presence:list` | server→all | Updated list of connected users |
| `document:join/leave` | client→server | Subscribe to a document room |
| `document:init` | server→client | Full document content on join |
| `document:update` | bidirectional | Content delta sync |
| `document:cursor` | bidirectional | Cursor position broadcast |
| `whiteboard:join` | client→server | Join the shared whiteboard room |
| `whiteboard:update` | bidirectional | Excalidraw element sync |
| `chat:message` | bidirectional | New chat message (saved to DB) |
| `task:create/update/delete/reorder` | client→server | Mutate tasks |
| `task:list` | server→all | Broadcast full task list after mutation |

## Data persistence

All data is stored in **colab.db** (SQLite, created automatically):

- `documents` — id, title, content_json, updated_at
- `messages` — id, user_name, user_color, body, created_at
- `tasks` — id, title, status, priority, assignee, due_date, position

No migrations needed — schema is created on first run.
