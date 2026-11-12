import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, RoomView } from '../socketEvents';

export function useOnlineGame() {
    const [room, setRoom] = useState<RoomView | null>(null);

    useEffect(() => {
        socket.on('roomUpdated', setRoom);
        socket.connect();

        return () => {
            socket.off('roomUpdated', setRoom);
            socket.disconnect();
        };
    }, []);

    function createRoom(ownerName: string) {
        return socket.emitWithAck('createRoom', ownerName);
    }

    function joinRoom(payload: JoinRoomPayload) {
        return socket.emitWithAck('joinRoom', payload);
    }

    return { room, createRoom, joinRoom };
}
