import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, RoomView } from '../socketEvents';
import type { Move, PlayerView } from '../game';

export function useOnlineGame() {
    const [room, setRoom] = useState<RoomView | null>(null);
    const [playerView, setPlayerView] = useState<PlayerView | null>(null);

    useEffect(() => {
        socket.on('roomUpdated', setRoom);
        socket.on('gameUpdated', setPlayerView);
        socket.connect();

        return () => {
            socket.off('roomUpdated', setRoom);
            socket.off('gameUpdated', setPlayerView);
            socket.disconnect();
        };
    }, []);

    function createRoom(ownerName: string) {
        return socket.emitWithAck('createRoom', ownerName);
    }

    function joinRoom(payload: JoinRoomPayload) {
        return socket.emitWithAck('joinRoom', payload);
    }

    function startGame() {
        return socket.emitWithAck('startGame');
    }

    function makeMove(move: Move) {
        return socket.emitWithAck('move', move);
    }

    function startNextRound() {
        return socket.emitWithAck('startNextRound');
    }

    function returnToRoom() {
        return socket.emitWithAck('returnToRoom');
    }

    return {
        room,
        playerView,
        createRoom,
        joinRoom,
        startGame,
        makeMove,
        startNextRound,
        returnToRoom,
    };
}
