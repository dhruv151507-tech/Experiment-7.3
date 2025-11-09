# Socket.io Real-Time Chat (Express + React)

A minimal but robust real-time chat app using WebSocket connections via Socket.io.
Includes rooms, user list, system messages, typing indicators, and a clean UI.

## Prerequisites
- Node.js 18+ and npm

## Quick Start (Two Terminals)
### 1) Server
```bash
cd server
npm install
npm run dev   # or: npm start
# http://localhost:5000
```

### 2) Client
```bash
cd client
npm install
npm run dev
# http://localhost:5173
```

> If your ports differ, set the client env: create `client/.env` with `VITE_SERVER_URL=http://localhost:5000`.
> You can also set `CLIENT_ORIGIN` on the server to allow other origins.

## Features
- Join with username + room
- Realtime messages (`chat:message`)
- Typing indicator (`chat:typing`)
- System messages on join/leave
- Live user list per room
- CORS preconfigured for local dev
