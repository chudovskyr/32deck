import { useState } from 'react';
import {
    createGame,
    getPlayerView,
    makeMove,
    startNextRound,
    type GameState,
    type Move,
} from '../../shared/games/mauMau/game';
import { PlayerScreen } from '../components/PlayerScreen';

const PLAYERS = [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
];

function createLocalGame(): GameState {
    const result = createGame(PLAYERS);
    if (!result.ok) {
        throw new Error(result.error);
    }
    return result.game;
}

export default function LocalGame() {
    const [gameState, setGameState] = useState(createLocalGame);

    function handleMove(move: Move) {
        const result = makeMove(gameState, move);
        if (!result.ok) {
            console.warn(result.error);
            return;
        }
        setGameState(result.game);
    }

    function handleNextRound() {
        const result = startNextRound(gameState);
        if (!result.ok) {
            console.warn(result.error);
            return;
        }
        setGameState(result.game);
    }

    function handlePlayAgain() {
        setGameState(createLocalGame());
    }

    return PLAYERS.map(({ id }) => (
        <PlayerScreen
            key={id}
            playerView={getPlayerView(gameState, id)}
            onMove={handleMove}
            onNextRound={handleNextRound}
            onPlayAgain={handlePlayAgain}
        />
    ));
}
