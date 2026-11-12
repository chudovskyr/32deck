import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from './socketEvents.ts';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
    'http://localhost:3001',
    { autoConnect: false },
);
