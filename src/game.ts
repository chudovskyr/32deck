import {
    applyMove,
    createRound,
    getRoundLoser,
    getRoundView,
    type Move,
    type RoundState,
    type RoundView,
} from './engine.ts';

export { isPlayable, type Move, type Pending } from './engine.ts';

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
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 5;

export function createGame(players: { id: string; name: string }[]): GameState {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        throw new Error(`Game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`);
    }

    const gamePlayers = players.map((player) => ({ ...player, cardsToDeal: STARTING_CARDS }));
    const startingPlayer = players[Math.floor(Math.random() * players.length)];

    return {
        players: gamePlayers,
        round: createRound(gamePlayers, startingPlayer.id),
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
    // if someone with only 1 card remaining loses the last round, they are the game loser
    return roundLoserId && getPlayer(game, roundLoserId).cardsToDeal === 1 ? roundLoserId : null;
}

export function makeMove(game: GameState, move: Move): GameState {
    const round = applyMove(game.round, move);
    // same object on invalid move so React skips re-render
    return round === game.round ? game : { ...game, round };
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

export function startNextRound(game: GameState): GameState {
    const roundLoserId = getRoundLoser(game.round);
    if (!roundLoserId) {
        throw new Error('Round is not over');
    }
    // would start the next round with 0 cards
    if (getGameLoser(game)) {
        throw new Error('Game is over');
    }

    const players = game.players.map((player) =>
        player.id === roundLoserId ? { ...player, cardsToDeal: player.cardsToDeal - 1 } : player,
    );

    return {
        players,
        round: createRound(players, roundLoserId),
    };
}
