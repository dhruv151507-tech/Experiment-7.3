import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

const PORT = 5000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));

app.get('/health', (_, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN }
});

function getUsersInRoom(room) {
  const roomSet = io.sockets.adapter.rooms.get(room);
  if (!roomSet) return [];
  const users = [];
  for (const socketId of roomSet) {
    const s = io.sockets.sockets.get(socketId);
    if (s?.data?.username) users.push({ id: socketId, username: s.data.username });
  }
  return users;
}

io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join', ({ username, room }) => {
    username = (username || 'Guest').trim().slice(0, 24);
    room = (room || 'lobby').trim().slice(0, 24) || 'lobby';
    socket.data.username = username;
    socket.data.room = room;
    socket.join(room);
    console.log(`👤 ${username} joined ${room}`);

    // Welcome and announce
    socket.emit('system', { text: `Welcome ${username}! You joined #${room}.`, ts: Date.now() });
    socket.to(room).emit('system', { text: `${username} joined the room.`, ts: Date.now() });
    io.to(room).emit('room:users', getUsersInRoom(room));
  });

  socket.on('chat:message', (text) => {
    const username = socket.data.username || 'Guest';
    const room = socket.data.room || 'lobby';
    const payload = { id: `${socket.id}-${Date.now()}`, username, text: String(text).slice(0, 2000), ts: Date.now() };
    io.to(room).emit('chat:message', payload);
  });

  socket.on('chat:typing', (isTyping) => {
    const username = socket.data.username || 'Guest';
    const room = socket.data.room || 'lobby';
    socket.to(room).emit('chat:typing', { username, isTyping: !!isTyping });
  });

  socket.on('disconnect', () => {
    const username = socket.data.username || 'Guest';
    const room = socket.data.room;
    if (room) {
      socket.to(room).emit('system', { text: `${username} left the room.`, ts: Date.now() });
      io.to(room).emit('room:users', getUsersInRoom(room));
    }
    console.log('❌ Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`✅ Server listening on http://localhost:${PORT}`);
  console.log(`   Allowing CORS from ${CLIENT_ORIGIN}`);
});
