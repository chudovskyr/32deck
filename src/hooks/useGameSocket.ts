import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../socketEvents';

export function useGameSocket() {
    useEffect(() => {
        const socket: Socket<ServerToClientEvents, ClientToServerEvents> =
            io('http://localhost:3001');
        socket.emit('echo', 'hi', (reply) => console.log(reply));

        return () => {
            socket.disconnect();
        };
    }, []);
}
