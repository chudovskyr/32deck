import { assert, describe, expect, test } from 'vitest';
import type { Card, Rank, Suit } from '../../deck.ts';
import type { RoundState } from './engine.ts';
import {
    applyBotMove,
    applyTimeoutMove,
    createGame,
    getCurrentPlayerId,
    getPhase,
    getPlayerView,
    makeMove,
    removePlayer,
    startNextRound,
    type GameState,
} from './game.ts';
import { SLOVAK_RULES, type Rules } from './rules.ts';

const CUSTOM_RULES: Rules = {
    startingCards: 4,
    drawRank: '10',
    drawCount: 2,
    skipRank: 'king',
    suitChangerRank: 'unter',
};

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
function makeGame(rules: Rules = SLOVAK_RULES): GameState {
    const round: RoundState = {
        rules,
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
        winnerIds: [],
        loserId: null,
    };
    return {
        rules,
        players: [
            { id: 'a', name: 'A', cardsToDeal: 5 },
            { id: 'b', name: 'B', cardsToDeal: 5 },
            { id: 'c', name: 'C', cardsToDeal: 5 },
        ],
        round,
        roundNumber: 1,
        loser: null,
    };
}

// a plays the last card, c is the only one left with cards
function endRoundWithLoserC(game: GameState): GameState {
    const result = makeMove(game, { playerId: 'a', type: 'play', playedCardIds: ['hearts-8'] });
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

    test('deals 5 cards to every player, starts round 1, nobody has lost yet', () => {
        const result = createGame(makePlayers(3));
        assert(result.ok);
        const { players, round, roundNumber, loser } = result.game;

        expect(players.map(({ cardsToDeal }) => cardsToDeal)).toEqual([5, 5, 5]);
        expect(Object.values(round.hands).map((hand) => hand.length)).toEqual([5, 5, 5]);
        expect(['a', 'b', 'c']).toContain(currentPlayerId(round));
        expect(roundNumber).toBe(1);
        expect(loser).toBe(null);
    });

    test('deals the starting cards from the rules', () => {
        const result = createGame(makePlayers(3), CUSTOM_RULES);
        assert(result.ok);
        const { players, round } = result.game;

        expect(players.map(({ cardsToDeal }) => cardsToDeal)).toEqual([4, 4, 4]);
        expect(Object.values(round.hands).map((hand) => hand.length)).toEqual([4, 4, 4]);
    });
});

describe('getPhase', () => {
    test('is playing until someone loses the round', () => {
        expect(getPhase(makeGame())).toBe('playing');
    });

    test('is roundOver when the loser can still play the next round', () => {
        expect(getPhase(endRoundWithLoserC(makeGame()))).toBe('roundOver');
    });

    test('is gameOver when the loser has no cards left to start with', () => {
        expect(getPhase(makeGameOver())).toBe('gameOver');
    });
});

describe('getCurrentPlayerId', () => {
    test('moves to the next player with cards after a move', () => {
        const game = makeGame();
        const result = makeMove(game, { playerId: 'a', type: 'draw' });
        assert(result.ok);

        expect(getCurrentPlayerId(game)).toBe('a');
        expect(getCurrentPlayerId(result.game)).toBe('c');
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

    test('includes the phase', () => {
        expect(getPlayerView(makeGame(), 'a').phase).toBe('playing');
        expect(getPlayerView(makeGameOver(), 'a').phase).toBe('gameOver');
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

    test('a forced suit changer from the rules keeps its own suit', () => {
        const game = makeGame(CUSTOM_RULES);
        game.round.drawPile = [];
        game.round.hands.a = [card('leaves-unter')];

        const result = applyTimeoutMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('leaves-unter'));
        expect(result.game.round.currentSuit).toBe('leaves');
    });

    test('throws for a player who is not on turn', () => {
        expect(() => applyTimeoutMove(makeGame(), 'c')).toThrow('No timeout move for c');
    });
});

describe('applyBotMove', () => {
    test('plays a playable card instead of drawing', () => {
        const result = applyBotMove(makeGame(), 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('hearts-8'));
    });

    test('prefers a 7', () => {
        const game = makeGame();
        game.round.hands.a = [card('hearts-8'), card('hearts-7')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('hearts-7'));
        expect(result.game.round.pending).toEqual({ type: 'draws', count: 3 });
    });

    test('prefers an ace', () => {
        const game = makeGame();
        game.round.hands.a = [card('hearts-8'), card('hearts-ace')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('hearts-ace'));
        expect(result.game.round.pending).toEqual({ type: 'skips', count: 1 });
    });

    test('plays all cards of the same rank together', () => {
        const game = makeGame();
        game.round.hands.a = [card('hearts-8'), card('leaves-8'), card('bells-king')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('bells-king')]);
    });

    test('saves obers for when nothing else fits', () => {
        const game = makeGame();
        game.round.hands.a = [card('leaves-ober'), card('hearts-10')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('leaves-ober')]);
    });

    test('prefers the skip rank from the rules', () => {
        const game = makeGame(CUSTOM_RULES);
        game.round.hands.a = [card('hearts-ace'), card('hearts-king')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('hearts-king'));
        expect(result.game.round.pending).toEqual({ type: 'skips', count: 1 });
    });

    test('saves the suit changer from the rules, an ober is a normal card', () => {
        const game = makeGame(CUSTOM_RULES);
        game.round.hands.a = [card('leaves-unter'), card('hearts-ober')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('leaves-unter')]);
    });

    test('an ober picks the suit with the most cards left in hand', () => {
        const game = makeGame();
        game.round.hands.a = [
            card('acorns-8'),
            card('hearts-ober'),
            card('bells-7'),
            card('leaves-ober'),
            card('leaves-10'),
            card('bells-king'),
        ];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([
            card('acorns-8'),
            card('bells-7'),
            card('leaves-10'),
            card('bells-king'),
        ]);
        expect(result.game.round.currentSuit).toBe('bells');
    });

    test('answers a pending ace with an ace', () => {
        const game = makeGame();
        game.round.pending = { type: 'skips', count: 1 };
        game.round.hands.a = [card('hearts-8'), card('bells-ace')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.playPile.at(-1)).toEqual(card('bells-ace'));
    });

    test('skips a pending ace without an ace', () => {
        const game = makeGame();
        game.round.pending = { type: 'skips', count: 1 };

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('hearts-8')]);
        expect(currentPlayerId(result.game.round)).toBe('c');
    });

    test('draws when nothing is playable', () => {
        const game = makeGame();
        game.round.hands.a = [card('bells-10')];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toHaveLength(2);
    });

    test('skips when nothing is playable and there is nothing to draw', () => {
        const game = makeGame();
        game.round.hands.a = [card('bells-10')];
        game.round.drawPile = [];

        const result = applyBotMove(game, 'a');
        assert(result.ok);

        expect(result.game.round.hands.a).toEqual([card('bells-10')]);
        expect(currentPlayerId(result.game.round)).toBe('c');
    });

    // smoke test
    test('bots play a whole game without an invalid move', () => {
        const created = createGame(makePlayers(3));
        assert(created.ok);
        let game = created.game;

        for (let step = 0; step < 10_000 && !game.loser?.isGameLoser; step++) {
            const result = game.loser
                ? startNextRound(game)
                : applyBotMove(game, currentPlayerId(game.round));
            if (!result.ok) {
                throw new Error(result.error);
            }
            game = result.game;
        }

        expect(game.loser?.isGameLoser).toBe(true);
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

    test('keeps the round number', () => {
        const game = removePlayer({ ...makeGame(), roundNumber: 3 }, 'b');

        expect(game.roundNumber).toBe(3);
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

    test('counts up the round number', () => {
        const result = startNextRound(endRoundWithLoserC(makeGame()));
        assert(result.ok);

        expect(result.game.roundNumber).toBe(2);
    });
});
