import { useState } from 'react';
import {
    applyMove,
    createInitialState,
    getPlayerView,
    type GameState,
    type Move,
    type PlayerInputData,
} from '../engine';
import { PlayerScreen } from './PlayerScreen';

const PLAYERS: PlayerInputData[] = [
    { name: 'A', cardsToDeal: 5 },
    { name: 'B', cardsToDeal: 5 },
];

export function LocalGame() {
    const [gameState, setGameState] = useState<GameState>(() => createInitialState(PLAYERS));
    const { playersOrder } = gameState;

    function sendMove(move: Move) {
        const newState = applyMove(gameState, move);
        setGameState(newState);
    }

    return (
        <>
            <PlayerScreen
                playerView={getPlayerView(gameState, playersOrder[0])}
                sendMove={sendMove}
            ></PlayerScreen>
            <PlayerScreen
                playerView={getPlayerView(gameState, playersOrder[1])}
                sendMove={sendMove}
            ></PlayerScreen>
        </>
    );
}
