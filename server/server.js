
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
  maxHttpBufferSize: 1e7, // 10MB limit for ephemeral media
  pingTimeout: 5000,
  pingInterval: 10000
});

/**
 * VOLATILE REGISTRY (RAM ONLY)
 * Map: userId -> { socketId, profile }
 * POLICY: No persistence. Wiped on restart.
 */
const registry = new Map();

function broadcastPresence() {
  const users = Array.from(registry.values()).map(u => u.profile);
  io.emit('presence:list', users);
}

io.on('connection', (socket) => {
  let boundUserId = null;

  socket.on('presence:join', (profile) => {
    if (!profile || !profile.id) return;
    boundUserId = profile.id;
    registry.set(boundUserId, {
      socketId: socket.id,
      profile: { ...profile, status: 'online' }
    });
    broadcastPresence();
  });

  // Pure Binary/JSON Routing - Server is blind to E2EE payloads
  socket.on('relay:payload', ({ to, payload }) => {
    const target = registry.get(to);
    if (target) {
      io.to(target.socketId).emit('relay:payload', {
        from: boundUserId,
        payload 
      });
    }
  });

  // P2P WebRTC Signaling Relay
  socket.on('signal:exchange', ({ to, signal, type }) => {
    const target = registry.get(to);
    if (target) {
      io.to(target.socketId).emit('signal:exchange', {
        from: boundUserId,
        signal,
        type
      });
    }
  });

  socket.on('disconnect', () => {
    if (boundUserId) {
      registry.delete(boundUserId);
      broadcastPresence();
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  // Silent production start - Zero logs of user data
});
