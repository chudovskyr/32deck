import { useState } from 'react';
import { createGame, getPlayerView, makeMove, type GameState, type Move } from '../game';
import { PlayerScreen } from './PlayerScreen';

const PLAYERS = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
];

export function LocalGame() {
    const [gameState, setGameState] = useState<GameState>(() => createGame(PLAYERS));

    function sendMove(move: Move) {
        setGameState((game) => makeMove(game, move));
    }

    return PLAYERS.map(({ id }) => (
        <PlayerScreen key={id} playerView={getPlayerView(gameState, id)} sendMove={sendMove} />
    ));
}
