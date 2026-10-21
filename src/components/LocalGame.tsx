import { useState } from 'react';
import {
    applyMove,
    createRound,
    getPlayerView,
    type RoundState,
    type Move,
    type PlayerInputData,
} from '../engine';
import { PlayerScreen } from './PlayerScreen';

const PLAYERS: PlayerInputData[] = [
    { name: 'A', cardsToDeal: 5 },
    { name: 'B', cardsToDeal: 5 },
];

export function LocalGame() {
    const [gameState, setGameState] = useState<RoundState>(() => createRound(PLAYERS));
    const { playersOrder } = gameState;

    function sendMove(move: Move) {
        setGameState((state) => applyMove(state, move));
    }

    return playersOrder.map((id) => (
        <PlayerScreen key={id} playerView={getPlayerView(gameState, id)} sendMove={sendMove} />
    ));
}
