import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, RoomView } from '../socketEvents';
import type { Move, PlayerView } from '../game';

export function useOnlineGame() {
    const [room, setRoom] = useState<RoomView | null>(null);
    const [playerView, setPlayerView] = useState<PlayerView | null>(null);

    const [isReplaced, setIsReplaced] = useState(false);

    useEffect(() => {
        function handleConnectionReplaced() {
            setIsReplaced(true);
        }

        socket.on('roomUpdated', setRoom);
        socket.on('gameUpdated', setPlayerView);
        socket.on('connectionReplaced', handleConnectionReplaced);
        socket.connect();

        return () => {
            socket.off('roomUpdated', setRoom);
            socket.off('gameUpdated', setPlayerView);
            socket.off('connectionReplaced', handleConnectionReplaced);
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

    function leaveRoom() {
        return socket.emitWithAck('leaveRoom');
    }

    return {
        room,
        playerView,
        isReplaced,
        createRoom,
        joinRoom,
        startGame,
        makeMove,
        startNextRound,
        returnToRoom,
        leaveRoom,
    };
}
