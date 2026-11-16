import {
    applyMove,
    createRound,
    getRoundLoser,
    getRoundView,
    removePlayer as removeRoundPlayer,
    type Move,
    type RoundState,
    type RoundView,
} from './engine.ts';
import type { Result } from './result.ts';

export { type Move, type Pending } from './engine.ts';

export interface Player {
    id: string;
    name: string;
    cardsToDeal: number; // the loser of a round gets one card fewer
}

export interface GameState {
    players: Player[]; // seat order
    round: RoundState;
}

export interface PlayerView extends RoundView {
    myName: string;
    opponents: { id: string; name: string; cardCount: number }[];
    roundLoserId: string | null;
    gameLoserId: string | null;
}

const STARTING_CARDS = 5;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export function createGame(players: { id: string; name: string }[]): Result<{ game: GameState }> {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        return { ok: false, error: `Game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players` };
    }

    const gamePlayers = players.map((player) => ({ ...player, cardsToDeal: STARTING_CARDS }));
    const startingPlayer = players[Math.floor(Math.random() * players.length)];

    return {
        ok: true,
        game: { players: gamePlayers, round: createRound(gamePlayers, startingPlayer.id) },
    };
}

function getPlayer(game: GameState, playerId: string): Player {
    const player = game.players.find(({ id }) => id === playerId);
    if (!player) {
        throw new Error(`Player ${playerId} is not in the game`);
    }
    return player;
}

export function getGameLoser(game: GameState): string | null {
    const roundLoserId = getRoundLoser(game.round);
    // if someone loses the round and had only 1, they are loser of the game
    return roundLoserId && getPlayer(game, roundLoserId).cardsToDeal === 1 ? roundLoserId : null;
}

export function makeMove(game: GameState, move: Move): Result<{ game: GameState }> {
    const result = applyMove(game.round, move);
    if (!result.ok) {
        return result;
    }
    return { ok: true, game: { ...game, round: result.round } };
}

export function removePlayer(game: GameState, playerId: string): GameState {
    const seatIndex = game.players.findIndex(({ id }) => id === playerId);
    if (seatIndex === -1) {
        throw new Error(`Player ${playerId} is not in the game`);
    }
    const players = game.players.filter(({ id }) => id !== playerId);

    // todo: removing a player shouldn't start a new round
    if (getRoundLoser(game.round) === playerId) {
        const nextSeatId = players[seatIndex % players.length].id;
        return { players, round: createRound(players, nextSeatId) };
    }

    return { players, round: removeRoundPlayer(game.round, playerId) };
}

export function getPlayerView(game: GameState, playerId: string): PlayerView {
    const { players, round } = game;

    // seat order starting with the player after me
    const myIndex = players.findIndex(({ id }) => id === playerId);
    const opponents = [...players.slice(myIndex + 1), ...players.slice(0, myIndex)].map(
        ({ id, name }) => ({ id, name, cardCount: round.hands[id].length }),
    );

    return {
        ...getRoundView(round, playerId),
        myName: getPlayer(game, playerId).name,
        opponents,
        roundLoserId: getRoundLoser(round),
        gameLoserId: getGameLoser(game),
    };
}

export function startNextRound(game: GameState): Result<{ game: GameState }> {
    const roundLoserId = getRoundLoser(game.round);
    if (!roundLoserId) {
        return { ok: false, error: 'Round is not over' };
    }
    // would start the next round with 0 cards
    if (getGameLoser(game)) {
        return { ok: false, error: 'Game is over' };
    }

    const players = game.players.map((player) =>
        player.id === roundLoserId ? { ...player, cardsToDeal: player.cardsToDeal - 1 } : player,
    );

    return { ok: true, game: { players, round: createRound(players, roundLoserId) } };
}
