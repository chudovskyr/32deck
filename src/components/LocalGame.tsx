import { useState } from 'react';
import { applyMove, getPlayerView, type Move } from '../engine';
import { createGame, type GameState } from '../game';
import { PlayerScreen } from './PlayerScreen';

const PLAYERS = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
];

export function LocalGame() {
    const [gameState, setGameState] = useState<GameState>(() => createGame(PLAYERS));
    const { round } = gameState;

    function sendMove(move: Move) {
        setGameState((game) => ({ ...game, round: applyMove(game.round, move) }));
    }

    return round.playersOrder.map((id) => (
        <PlayerScreen key={id} playerView={getPlayerView(round, id)} sendMove={sendMove} />
    ));
}
