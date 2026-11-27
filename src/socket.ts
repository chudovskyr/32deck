import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../shared/socketEvents.ts';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
    'http://localhost:3001',
    {
        autoConnect: false,
        auth: (cb) => cb({ token: localStorage.getItem('token') }),
    },
);

socket.on('session', (token) => localStorage.setItem('token', token));
