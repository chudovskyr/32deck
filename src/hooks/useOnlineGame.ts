import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, OnlineState } from '../socketEvents';
import type { Move } from '../game';
import type { Result } from '../result';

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

    async function timeoutEmit(emit: (s: typeof socket) => Promise<Result>): Promise<Result> {
        if (!socket.connected) {
            return { ok: false, error: 'not connected to the server' };
        }
        try {
            return await emit(socket.timeout(5000));
        } catch {
            return { ok: false, error: 'server is not responding' };
        }
    }

    function createRoom(ownerName: string) {
        return timeoutEmit((s) => s.emitWithAck('createRoom', ownerName));
    }

    function joinRoom(payload: JoinRoomPayload) {
        return timeoutEmit((s) => s.emitWithAck('joinRoom', payload));
    }

    function startGame() {
        return timeoutEmit((s) => s.emitWithAck('startGame'));
    }

    function makeMove(move: Move) {
        return timeoutEmit((s) => s.emitWithAck('move', move));
    }

    function startNextRound() {
        return timeoutEmit((s) => s.emitWithAck('startNextRound'));
    }

    function returnToRoom() {
        return timeoutEmit((s) => s.emitWithAck('returnToRoom'));
    }

    function leaveRoom() {
        return timeoutEmit((s) => s.emitWithAck('leaveRoom'));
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
