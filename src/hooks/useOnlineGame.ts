import { useEffect, useState } from 'react';
import { socket } from '../socket';
import type { JoinRoomPayload, OnlineState } from '../../shared/socketEvents';
import type { GameMove, GameRules, GameType } from '../../shared/games/games';
import type { Result } from '../../shared/result';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'replaced';

export function useOnlineGame() {
    const [state, setState] = useState<OnlineState | null>(null);
    const [status, setStatus] = useState<ConnectionStatus>('connecting');

    useEffect(() => {
        function handleConnectionReplaced() {
            setStatus('replaced');
        }

        function handleConnect() {
            setStatus('connected');
        }

        function handleDisconnect() {
            setStatus((s) => (s === 'replaced' ? 'replaced' : 'reconnecting'));
        }

        socket.on('stateUpdated', setState);
        socket.on('connectionReplaced', handleConnectionReplaced);
        socket.on('connect', handleConnect);
        socket.on('disconnect', handleDisconnect);
        socket.connect();

        return () => {
            socket.off('stateUpdated', setState);
            socket.off('connectionReplaced', handleConnectionReplaced);
            socket.off('connect', handleConnect);
            socket.off('disconnect', handleDisconnect);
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

    function createRoom(playerName: string) {
        return timeoutEmit((s) => s.emitWithAck('createRoom', { playerName }));
    }

    function joinRoom(payload: JoinRoomPayload) {
        return timeoutEmit((s) => s.emitWithAck('joinRoom', payload));
    }

    function startGame() {
        return timeoutEmit((s) => s.emitWithAck('startGame'));
    }

    function makeMove(move: GameMove) {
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

    function addBot() {
        return timeoutEmit((s) => s.emitWithAck('addBot'));
    }

    function removeBot(botId: string) {
        return timeoutEmit((s) => s.emitWithAck('removeBot', { botId }));
    }

    function setGameType(gameType: GameType) {
        return timeoutEmit((s) => s.emitWithAck('setGameType', { gameType }));
    }

    function setRules(rules: GameRules) {
        return timeoutEmit((s) => s.emitWithAck('setRules', { rules }));
    }

    return {
        room: state?.room ?? null,
        game: state?.game ?? null,
        turnTimer: state?.turnTimer ?? null,
        status,
        createRoom,
        joinRoom,
        startGame,
        makeMove,
        startNextRound,
        returnToRoom,
        leaveRoom,
        addBot,
        removeBot,
        setGameType,
        setRules,
    };
}
