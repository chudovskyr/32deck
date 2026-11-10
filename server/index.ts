import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../src/socketEvents.ts';

const port = Number(process.env.PORT ?? 3001);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(port, {
    cors: { origin: 'http://localhost:5173' },
});

io.on('connection', (socket) => {
    socket.on('echo', (text, callback) => {
        callback(text);
    });
});

console.log(`Socket.IO server on port ${port}`);
