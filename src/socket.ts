import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../shared/socketEvents.ts';

const serverUrl = import.meta.env.VITE_SERVER_URL ?? 'http://localhost:3001';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(serverUrl, {
    autoConnect: false,
    auth: (cb) => cb({ token: localStorage.getItem('token') }),
});

socket.on('session', (token) => localStorage.setItem('token', token));
