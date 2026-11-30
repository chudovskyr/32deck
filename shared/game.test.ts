import { assert, describe, expect, test } from 'vitest';
import type { Card, Rank, Suit } from './deck.ts';
import type { RoundState } from './engine.ts';
import {
    applyTimeoutMove,
    createGame,
    getPlayerView,
    makeMove,
    removePlayer,
    startNextRound,
    type GameState,
} from './game.ts';

// 'hearts-7' transforms to { suit: 'hearts', rank: '7', id: 'hearts-7' }
function card(id: Card['id']): Card {
    const [suit, rank] = id.split('-') as [Suit, Rank];
    return { suit, rank, id };
}

// players a, b, c... named A, B, C...
function makePlayers(count: number): { id: string; name: string }[] {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, count);
    return ids.map((id) => ({ id, name: id.toUpperCase() }));
}

// a's turn, b is already out, a can end the round by playing hearts-8
function makeGame(): GameState {
    const round: RoundState = {
        playersOrder: ['a', 'b', 'c'],
        currentPlayerIndex: 0,
        hands: {
            a: [card('hearts-8')],
            b: [],
            c: [card('acorns-8'), card('bells-10')],
        },
        drawPile: [card('leaves-10')],
        playPile: [card('hearts-9')],
        currentSuit: 'hearts',
        pending: null,
        loserId: null,
    };
    return {
        players: [
            { id: 'a', name: 'A', cardsToDeal: 5 },
            { id: 'b', name: 'B', cardsToDeal: 5 },
            { id: 'c', name: 'C', cardsToDeal: 5 },
        ],
        round,
        loser: null,
    };
}

// a plays the last card, c is the only one left with cards
function endRoundWithLoserC(game: GameState): GameState {
    const result = makeMove(game, { playerId: 'a', type: 'play', playedCardsIds: ['hearts-8'] });
    assert(result.ok);
    return result.game;
}

// c loses the round with only 1 card to deal, so c loses the game
function makeGameOver(): GameState {
    const game = makeGame();
    game.players[2].cardsToDeal = 1;
    return endRoundWithLoserC(game);
}

function currentPlayerId(round: RoundState): string {
    return round.playersOrder[round.currentPlayerIndex];
}

describe('createGame', () => {
    test('needs 2 to 5 players', () => {
        const error = { ok: false, error: 'Game needs 2-5 players' };

        expect(createGame(makePlayers(1))).toEqual(error);
        expect(createGame(makePlayers(6))).toEqual(error);
    });

    test('deals 5 cards to every player, nobody has lost yet', () => {
        const result = createGame(makePlayers(3));
        assert(result.ok);
        const { players, round, loser } = result.game;

        expect(players.map(({ cardsToDeal }) => cardsToDeal)).toEqual([5, 5, 5]);
        expect(Object.values(round.hands).map((hand) => hand.length)).toEqual([5, 5, 5]);
        expect(['a', 'b', 'c']).toContain(currentPlayerId(round));
        expect(loser).toBe(null);
    });
});

describe('getPlayerView', () => {
    test('lists opponents in seat order, starting after me', () => {
        const view = getPlayerView(makeGame(), 'b');

        expect(view.myName).toBe('B');
        expect(view.opponents).toEqual([
            { id: 'c', name: 'C', cardCount: 2 },
            { id: 'a', name: 'A', cardCount: 1 },
        ]);
    });

    test('shows the loser even after they left', () => {
        const game = removePlayer(endRoundWithLoserC(makeGame()), 'c');

        expect(getPlayerView(game, 'a').loser).toEqual({ id: 'c', name: 'C', isGameLoser: false });
    });
});

describe('makeMove', () => {
    test('returns the error for an invalid move', () => {
        const result = makeMove(makeGame(), { playerId: 'b', type: 'draw' });

        expect(result).toEqual({ ok: false, error: 'Not your turn' });
    });

    test("a move that doesn't end the round leaves no loser", () => {
        const result = makeMove(makeGame(), { playerId: 'a', type: 'draw' });
        assert(result.ok);

        expect(result.game.loser).toBe(null);
    });

    test('saves the loser when the round ends', () => {
        const game = endRoundWithLoserC(makeGame());

        expect(game.loser).toEqual({ id: 'c', name: 'C', isGameLoser: false });
    });

    test('losing a round with 1 card to deal loses the game', () => {
        const game = makeGame();
        game.players[2].cardsToDeal = 1;

        expect(endRoundWithLoserC(game).loser).toEqual({ id: 'c', name: 'C', isGameLoser: true });
    });
});

describe('applyTimeoutMove', () => {
    test('draws a card on a normal turn', () => {
        const result = applyTimeoutMove(makeGame(), 'a');
        assert(result.ok);
        const { round } = result.game;

        expect(round.hands.a).toHaveLength(2);
        expect(currentPlayerId(round)).toBe('c');
    });

    test('accepts a pending 7 by drawing the cards', () => {
        const game = makeGame();
        game.round.pending = { type: 'draws', count: 3 };
        game.round.drawPile = [card('leaves-10'), card('leaves-king'), card('bells-7')];

        const result = applyTimeoutMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toHaveLength(4);
        expect(result.game.round.pending).toBe(null);
    });

    test('accepts a pending ace by skipping', () => {
        const game = makeGame();
        game.round.pending = { type: 'skips', count: 1 };

        const result = applyTimeoutMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('hearts-8')]);
        expect(currentPlayerId(result.game.round)).toBe('c');
    });

    test('plays a card when there is nothing to draw', () => {
        const game = makeGame();
        game.round.drawPile = [];

        const result = applyTimeoutMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('hearts-8'));
        expect(result.game.loser?.id).toBe('c');
    });

    test('a forced ober keeps its own suit', () => {
        const game = makeGame();
        game.round.drawPile = [];
        game.round.hands.a = [card('leaves-ober')];

        const result = applyTimeoutMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.currentSuit).toBe('leaves');
    });

    test('throws for a player who is not on turn', () => {
        expect(() => applyTimeoutMove(makeGame(), 'c')).toThrow('No timeout move for c');
    });
});

describe('removePlayer', () => {
    test('mid-round, the round continues without them', () => {
        const game = removePlayer(makeGame(), 'b');

        expect(game.players.map(({ id }) => id)).toEqual(['a', 'c']);
        expect(game.round.playersOrder).toEqual(['a', 'c']);
        expect(game.loser).toBe(null);
    });

    test('mid-round, if only one player with cards is left, the leaver loses the round', () => {
        const game = removePlayer(makeGame(), 'c');

        expect(game.loser).toEqual({ id: 'c', name: 'C', isGameLoser: false });
    });

    test('the round loser leaving keeps the round over', () => {
        const game = removePlayer(endRoundWithLoserC(makeGame()), 'c');

        expect(game.round.playersOrder).toEqual(['a', 'b']);
        expect(game.round.loserId).toBe('c');
        expect(game.loser).toEqual({ id: 'c', name: 'C', isGameLoser: false });
    });

    test('the game loser leaving keeps the game over', () => {
        const game = removePlayer(makeGameOver(), 'c');

        expect(game.loser).toEqual({ id: 'c', name: 'C', isGameLoser: true });
    });
});

describe('startNextRound', () => {
    test('fails while the round is in progress', () => {
        expect(startNextRound(makeGame())).toEqual({ ok: false, error: 'Round is not over' });
    });

    test('fails when the game is over', () => {
        expect(startNextRound(makeGameOver())).toEqual({ ok: false, error: 'Game is over' });
    });

    test('only the loser gets one card fewer, and starts', () => {
        const result = startNextRound(endRoundWithLoserC(makeGame()));
        assert(result.ok);
        const { players, round, loser } = result.game;

        expect(players.map(({ cardsToDeal }) => cardsToDeal)).toEqual([5, 5, 4]);
        expect(round.hands.c).toHaveLength(4);
        expect(currentPlayerId(round)).toBe('c');
        expect(loser).toBe(null);
    });

    test('if the loser left, the first player starts', () => {
        const result = startNextRound(removePlayer(endRoundWithLoserC(makeGame()), 'c'));
        assert(result.ok);
        const { round } = result.game;

        expect(round.playersOrder).toEqual(['a', 'b']);
        expect(currentPlayerId(round)).toBe('a');
    });
});
