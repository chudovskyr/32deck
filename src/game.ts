import { createRound, getRoundLoser, type RoundState } from './engine.ts';

export interface GameState {
    cardsToDeal: Record<string, number>; // per player id, the loser of a round gets one card fewer
    round: RoundState; // also holds player ids, names and seat order
}

const STARTING_CARDS = 5;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 5;

export function createGame(players: { id: string; name: string }[]): GameState {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        throw new Error(`Game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`);
    }

    const cardsToDeal = Object.fromEntries(players.map(({ id }) => [id, STARTING_CARDS]));
    const roundPlayers = players.map((player) => ({ ...player, cardsToDeal: STARTING_CARDS }));
    const startingPlayer = players[Math.floor(Math.random() * players.length)];

    return {
        cardsToDeal,
        round: createRound(roundPlayers, startingPlayer.id),
    };
}

export function getGameLoser(game: GameState): string | null {
    const roundLoserId = getRoundLoser(game.round);
    return roundLoserId && game.cardsToDeal[roundLoserId] === 1 ? roundLoserId : null;
}

export function startNextRound(game: GameState): GameState {
    const { round } = game;

    const roundLoserId = getRoundLoser(round);
    if (!roundLoserId) {
        throw new Error('Round is not over');
    }

    const cardsToDeal = { ...game.cardsToDeal, [roundLoserId]: game.cardsToDeal[roundLoserId] - 1 };
    if (cardsToDeal[roundLoserId] === 0) {
        throw new Error('Game is over');
    }

    const roundPlayers = round.playersOrder.map((id) => ({
        id,
        name: round.players[id].name,
        cardsToDeal: cardsToDeal[id],
    }));

    return {
        cardsToDeal,
        round: createRound(roundPlayers, roundLoserId),
    };
}
