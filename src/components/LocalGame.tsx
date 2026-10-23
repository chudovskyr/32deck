import { useState } from 'react';
import {
    createGame,
    getPlayerView,
    makeMove,
    startNextRound,
    type GameState,
    type Move,
} from '../game';
import { PlayerScreen } from './PlayerScreen';

const PLAYERS = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
];

export function LocalGame() {
    const [gameState, setGameState] = useState<GameState>(() => createGame(PLAYERS));

    function handleMove(move: Move) {
        setGameState((game) => makeMove(game, move));
    }

    function handleNextRound() {
        setGameState((game) => startNextRound(game));
    }

    function handleNewGame() {
        setGameState(createGame(PLAYERS));
    }

    return PLAYERS.map(({ id }) => (
        <PlayerScreen
            key={id}
            playerView={getPlayerView(gameState, id)}
            onMove={handleMove}
            onNextRound={handleNextRound}
            onNewGame={handleNewGame}
        />
    ));
}
