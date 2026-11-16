import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, OnlineState } from '../socketEvents';
import type { Move } from '../game';

export function useOnlineGame() {
    const [state, setState] = useState<OnlineState | null>(null);

    const [isReplaced, setIsReplaced] = useState(false);

    useEffect(() => {
        function handleConnectionReplaced() {
            setIsReplaced(true);
        }

        socket.on('stateUpdated', setState);
        socket.on('connectionReplaced', handleConnectionReplaced);
        socket.connect();

        return () => {
            socket.off('stateUpdated', setState);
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
        room: state?.room ?? null,
        game: state?.game ?? null,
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
