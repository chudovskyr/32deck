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
        setGameState((state) => applyMove(state, move));
    }

    return playersOrder.map((id) => (
        <PlayerScreen key={id} playerView={getPlayerView(gameState, id)} sendMove={sendMove} />
    ));
}
