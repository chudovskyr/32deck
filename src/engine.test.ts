import { describe, expect, test } from 'vitest';
import type { Card, Rank, Suit } from './deck.ts';
import { applyMove, getMoveError, type RoundState } from './engine.ts';

// 'hearts-7' transforms to { suit: 'hearts', rank: '7', id: 'hearts-7' }
function card(id: Card['id']): Card {
    const [suit, rank] = id.split('-') as [Suit, Rank];
    return { suit, rank, id };
}

// player 'a' is on turn, top card is the 9 of hearts, nothing pending
function makeRound(overrides: Partial<RoundState> = {}): RoundState {
    return {
        playersOrder: ['a', 'b', 'c'],
        currentPlayerIndex: 0,
        hands: {
            a: [card('hearts-8')],
            b: [card('bells-8')],
            c: [card('acorns-8')],
        },
        drawPile: [card('leaves-10')],
        playPile: [card('hearts-9')],
        currentSuit: 'hearts',
        pending: null,
        ...overrides,
    };
}

describe('getMoveError', () => {
    test('rejects a move if round is over', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [],
                c: [],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8'],
        });

        expect(error).toBe('Round is over');
    });

    test('rejects a move from a player who is not on turn', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'b',
            type: 'play',
            playedCardsIds: ['bells-8'],
        });

        expect(error).toBe('Not your turn');
    });

    test('rejects skip if cards can be drawn', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe("Can't skip, you can still draw");
    });

    test('rejects skip if nothing to draw but a card is playable', () => {
        const round = makeRound({
            drawPile: [],
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe("Can't skip, you have a playable card");
    });

    test('rejects skip if draws are pending and cards can be drawn', () => {
        const round = makeRound({
            pending: {
                type: 'draws',
                count: 3,
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe("Can't skip, you can still draw");
    });

    test('accepts skip if nothing to draw and no card is playable', () => {
        const round = makeRound({
            drawPile: [],
            playPile: [card('bells-9')],
            currentSuit: 'bells',
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe(null);
    });

    test('accepts skip if draws are pending, nothing to draw and no 7 in hand', () => {
        const round = makeRound({
            drawPile: [],
            playPile: [card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 3,
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe(null);
    });

    test('rejects skip if draws are pending and nothing to draw but a 7 in hand', () => {
        const round = makeRound({
            drawPile: [],
            playPile: [card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 3,
            },
            hands: {
                a: [card('leaves-7')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe("Can't skip, you have a playable card");
    });

    test('accepts draw if draw pile is empty but play pile can be reshuffled', () => {
        const round = makeRound({
            drawPile: [],
            playPile: [card('hearts-7'), card('hearts-9')],
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'draw',
        });

        expect(error).toBe(null);
    });

    test('rejects draw if skips are pending', () => {
        const round = makeRound({
            pending: {
                type: 'skips',
                count: 1,
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'draw',
        });

        expect(error).toBe('Play an ace or skip');
    });

    test('rejects draw if nothing to draw', () => {
        const round = makeRound({
            drawPile: [],
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'draw',
        });

        expect(error).toBe('No cards left to draw');
    });

    test('rejects play if no cards are played', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [],
        });

        expect(error).toBe('No cards played');
    });

    test('rejects play if a card is not in hand', () => {
        const round = makeRound();

        const cardNotInHand = 'leaves-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [cardNotInHand],
        });

        expect(error).toBe(`${cardNotInHand} not in hand`);
    });

    test('rejects play if card is played twice', () => {
        const round = makeRound();

        const duplicatedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [duplicatedCardId, duplicatedCardId],
        });

        expect(error).toBe(`${duplicatedCardId} played twice`);
    });

    test("rejects play if played cards don't match in rank", () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('hearts-10')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8', 'hearts-10'],
        });

        expect(error).toBe("Cards don't match in rank");
    });

    test('rejects play if card matches neither the current suit nor the top card rank', () => {
        const round = makeRound({
            playPile: [card('bells-9')],
            currentSuit: 'bells',
        });

        const playedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [playedCardId],
        });

        expect(error).toBe(`${playedCardId} doesn't match the table`);
    });

    test.each<{ match: string; playedCardId: Card['id'] }>([
        { match: 'current suit', playedCardId: 'hearts-8' },
        { match: 'top card rank', playedCardId: 'leaves-9' },
    ])('accepts play if card matches the $match', ({ playedCardId }) => {
        const round = makeRound({
            hands: {
                a: [card(playedCardId)],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [playedCardId],
        });

        expect(error).toBe(null);
    });

    test('accepts an ober with a chosen suit on any card', () => {
        const round = makeRound({
            hands: {
                a: [card('acorns-ober')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['acorns-ober'],
            chosenSuit: 'leaves',
        });

        expect(error).toBe(null);
    });

    test('accepts play of several cards of the same rank', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('leaves-8')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8', 'leaves-8'],
        });

        expect(error).toBe(null);
    });

    test('accepts play if card matches the suit chosen by an ober', () => {
        const round = makeRound({
            playPile: [card('hearts-ober')],
            currentSuit: 'bells',
            hands: {
                a: [card('bells-8')],
                b: [card('acorns-8')],
                c: [card('leaves-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['bells-8'],
        });

        expect(error).toBe(null);
    });

    test("rejects play if card matches the ober's suit instead of the chosen suit", () => {
        const round = makeRound({
            playPile: [card('hearts-ober')],
            currentSuit: 'bells',
        });

        const playedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: [playedCardId],
        });

        expect(error).toBe(`${playedCardId} doesn't match the table`);
    });

    test('rejects non-7 cards if draws are pending', () => {
        const round = makeRound({
            playPile: [card('bells-7')],
            pending: {
                type: 'draws',
                count: 3,
            },
            currentSuit: 'bells',
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8'],
        });

        expect(error).toBe('Play a 7 or draw');
    });

    test('accepts a 7 if draws are pending', () => {
        const round = makeRound({
            playPile: [card('bells-7')],
            pending: {
                type: 'draws',
                count: 3,
            },
            hands: {
                a: [card('leaves-7')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
            currentSuit: 'bells',
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['leaves-7'],
        });

        expect(error).toBe(null);
    });

    test('rejects non-ace cards if skips are pending', () => {
        const round = makeRound({
            playPile: [card('bells-ace')],
            pending: {
                type: 'skips',
                count: 3,
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8'],
        });

        expect(error).toBe('Play an ace or skip');
    });

    test('accepts an ace if skips are pending', () => {
        const round = makeRound({
            playPile: [card('bells-ace')],
            pending: {
                type: 'skips',
                count: 3,
            },
            hands: {
                a: [card('hearts-ace')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-ace'],
        });

        expect(error).toBe(null);
    });

    test('rejects an ober without a chosen suit', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-ober')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-ober'],
        });

        expect(error).toBe('Choose a suit for the ober');
    });

    test('rejects a chosen suit on a non-ober card', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardsIds: ['hearts-8'],
            chosenSuit: 'acorns',
        });

        expect(error).toBe('Only an ober can change the suit');
    });
});

describe('applyMove', () => {
    test('skip clears pending draws if nothing to draw', () => {
        const round = makeRound({
            drawPile: [],
            playPile: [card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 3,
            },
        });

        const newRound = applyMove(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(newRound.pending).toBe(null);
        expect(newRound.currentPlayerIndex).toBe(1);
    });
});
