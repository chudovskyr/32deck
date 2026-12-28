import { SUITS, type Card } from '../../deck.ts';
import {
    applyMove,
    createRound,
    getRoundView,
    removePlayer as removeRoundPlayer,
    type Move,
    type RoundState,
    type RoundView,
} from './engine.ts';
import type { Result } from '../../result.ts';
import type { GameDefinition, Phase } from '../gameDefinition.ts';
import { SLOVAK_RULES, type Rules } from './rules.ts';

export { type Move, type Pending } from './engine.ts';

export interface Player {
    id: string;
    name: string;
    cardsToDeal: number; // the loser of a round gets one card fewer
}

export interface Loser {
    id: string;
    name: string;
    isGameLoser: boolean;
}

export interface GameState {
    rules: Rules;
    players: Player[]; // seat order
    round: RoundState;
    roundNumber: number;
    loser: Loser | null; // kept in case the loser leaves
}

export interface PlayerView extends RoundView {
    myName: string;
    opponents: { id: string; name: string; cardCount: number }[];
    phase: Phase;
    loser: Loser | null;
    roundNumber: number;
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export function createGame(
    players: { id: string; name: string }[],
    rules: Rules = SLOVAK_RULES,
): Result<{ game: GameState }> {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
        return { ok: false, error: `Game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players` };
    }

    const gamePlayers = players.map((player) => ({ ...player, cardsToDeal: rules.startingCards }));
    const startingPlayer = players[Math.floor(Math.random() * players.length)];

    return {
        ok: true,
        game: {
            rules,
            players: gamePlayers,
            round: createRound(gamePlayers, startingPlayer.id, rules),
            roundNumber: 1,
            loser: null,
        },
    };
}

function findLoser(players: Player[], round: RoundState): Loser | null {
    if (!round.loserId) {
        return null;
    }
    const loser = players.find(({ id }) => id === round.loserId);
    if (!loser) {
        return null;
    }
    return { id: loser.id, name: loser.name, isGameLoser: loser.cardsToDeal === 1 };
}

export function makeMove(game: GameState, move: Move): Result<{ game: GameState }> {
    const result = applyMove(game.round, move);
    if (!result.ok) {
        return result;
    }
    const { round } = result;
    return { ok: true, game: { ...game, round, loser: findLoser(game.players, round) } };
}

function getSameRankCardIds(hand: Card[], card: Card) {
    const sameRankCards = hand
        .filter((c) => c.id !== card.id && c.rank === card.rank)
        .map((c) => c.id);
    return [card.id, ...sameRankCards];
}

export function applyBotMove(game: GameState, botId: string): Result<{ game: GameState }> {
    const { rules } = game;
    const { canDraw, canSkip, playableCardIds, myHand } = getPlayerView(game, botId);

    if (playableCardIds.length) {
        const playableCards = myHand.filter((c) => playableCardIds.includes(c.id));

        // first try to play a draw or skip card, then normal cards, then suit changers
        const drawOrSkipCard = playableCards.find(
            (c) => c.rank === rules.drawRank || c.rank === rules.skipRank,
        );
        const nonSuitChangerCard = playableCards.find((c) => c.rank !== rules.suitChangerRank);
        const firstCardToPlay = drawOrSkipCard ?? nonSuitChangerCard ?? playableCards[0];
        const cardIdsToPlay = getSameRankCardIds(myHand, firstCardToPlay);

        let chosenSuit = undefined;
        if (firstCardToPlay.rank === rules.suitChangerRank) {
            // pick the suit the bot has most of after this move
            const cardsLeft = myHand.filter((c) => !cardIdsToPlay.includes(c.id));
            const suitsLeft = SUITS.map((suit) => ({
                suit,
                count: cardsLeft.filter((c) => c.suit === suit).length,
            }));
            chosenSuit = suitsLeft.sort((a, b) => b.count - a.count)[0].suit;
        }

        return makeMove(game, {
            playerId: botId,
            type: 'play',
            playedCardIds: cardIdsToPlay,
            chosenSuit,
        });
    }

    if (canSkip) {
        return makeMove(game, {
            playerId: botId,
            type: 'skip',
        });
    }

    if (canDraw) {
        return makeMove(game, {
            playerId: botId,
            type: 'draw',
        });
    }

    throw new Error(`No bot move for ${botId}`);
}

export function applyTimeoutMove(game: GameState, playerId: string): Result<{ game: GameState }> {
    const { canDraw, canSkip, playableCardIds, myHand } = getPlayerView(game, playerId);

    if (canDraw) {
        return makeMove(game, {
            playerId,
            type: 'draw',
        });
    }

    if (canSkip) {
        return makeMove(game, {
            playerId,
            type: 'skip',
        });
    }

    const firstPlayableCard = myHand.find(({ id }) => id === playableCardIds[0]);
    if (firstPlayableCard) {
        return makeMove(game, {
            playerId,
            type: 'play',
            playedCardIds: [firstPlayableCard.id],
            chosenSuit:
                firstPlayableCard.rank === game.rules.suitChangerRank
                    ? firstPlayableCard.suit
                    : undefined,
        });
    }

    throw new Error(`No timeout move for ${playerId}`);
}

export function removePlayer(game: GameState, playerId: string): GameState {
    if (!game.players.some(({ id }) => id === playerId)) {
        throw new Error(`Player ${playerId} is not in the game`);
    }
    const players = game.players.filter(({ id }) => id !== playerId);

    const round = removeRoundPlayer(game.round, playerId);
    // the loser is kept even if they left, if leaving ends the round, the leaver loses
    return { ...game, players, round, loser: game.loser ?? findLoser(game.players, round) };
}

export function getPhase({ loser }: GameState): Phase {
    if (!loser) {
        return 'playing';
    }
    return loser.isGameLoser ? 'gameOver' : 'roundOver';
}

export function getCurrentPlayerId({ round }: GameState): string {
    return round.playersOrder[round.currentPlayerIndex];
}

export function getPlayerView(game: GameState, playerId: string): PlayerView {
    const { players, round, roundNumber } = game;

    // seat order starting with the player after me
    const myIndex = players.findIndex(({ id }) => id === playerId);
    if (myIndex === -1) {
        throw new Error(`Player ${playerId} is not in the game`);
    }
    const opponents = [...players.slice(myIndex + 1), ...players.slice(0, myIndex)].map(
        ({ id, name }) => ({ id, name, cardCount: round.hands[id].length }),
    );

    return {
        ...getRoundView(round, playerId),
        myName: players[myIndex].name,
        opponents,
        phase: getPhase(game),
        loser: game.loser,
        roundNumber,
    };
}

export function startNextRound(game: GameState): Result<{ game: GameState }> {
    const { loser } = game;
    if (!loser) {
        return { ok: false, error: 'Round is not over' };
    }
    // would start the next round with 0 cards
    if (loser.isGameLoser) {
        return { ok: false, error: 'Game is over' };
    }

    const players = game.players.map((player) =>
        player.id === loser.id ? { ...player, cardsToDeal: player.cardsToDeal - 1 } : player,
    );

    // the loser starts, if they left, the first player does
    const loserIsHere = players.some(({ id }) => id === loser.id);
    const startingPlayerId = loserIsHere ? loser.id : players[0].id;

    return {
        ok: true,
        game: {
            ...game,
            players,
            round: createRound(players, startingPlayerId, game.rules),
            roundNumber: game.roundNumber + 1,
            loser: null,
        },
    };
}

export const mauMau: GameDefinition<GameState, Move, PlayerView, Rules> = {
    name: 'mau mau',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    defaultRules: SLOVAK_RULES,
    createGame,
    startNextRound,
    removePlayer,
    makeMove,
    applyBotMove,
    applyTimeoutMove,
    getPhase,
    getCurrentPlayerId,
    getPlayerView,
};
