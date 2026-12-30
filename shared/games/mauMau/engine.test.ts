import { assert, describe, expect, test } from 'vitest';
import type { Card, Rank, Suit } from '../../deck.ts';
import {
    applyMove,
    createRound,
    getMoveError,
    findLoserId,
    getRoundView,
    removePlayer,
    type Move,
    type RoundState,
} from './engine.ts';
import { SLOVAK_RULES, type Rules } from './rules.ts';

// 'hearts-7' transforms to { suit: 'hearts', rank: '7', id: 'hearts-7' }
function card(id: Card['id']): Card {
    const [suit, rank] = id.split('-') as [Suit, Rank];
    return { suit, rank, id };
}

function makeRound(overrides: Partial<RoundState> = {}): RoundState {
    return {
        rules: SLOVAK_RULES,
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
        winnerIds: [],
        loserId: null,
        ...overrides,
    };
}

function okRound(round: Partial<RoundState>) {
    return { ok: true, round };
}

describe('getMoveError', () => {
    test('rejects a move if round is over', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [],
                c: [],
            },
            loserId: 'a',
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(error).toBe('Round is over');
    });

    test('rejects a move from a player who is not on turn', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'b',
            type: 'play',
            playedCardIds: ['bells-8'],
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

    test('rejects skip if draws are pending, draw pile empty and a 7 is playable', () => {
        const round = makeRound({
            playPile: [card('bells-7')],
            drawPile: [],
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

    test('accepts skip if skips are pending', () => {
        const round = makeRound({
            playPile: [card('bells-ace')],
            currentSuit: 'bells',
            pending: {
                type: 'skips',
                count: 1,
            },
        });

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(error).toBe(null);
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

    test('accepts skip if draws are pending but nothing to draw or play', () => {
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

        expect(error).toBe('Play ace or skip');
    });

    test('rejects play if no cards are played', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: [],
        });

        expect(error).toBe('No cards played');
    });

    test('rejects play if a card is not in hand', () => {
        const round = makeRound();

        const cardNotInHand = 'leaves-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: [cardNotInHand],
        });

        expect(error).toBe(`${cardNotInHand} not in hand`);
    });

    test('rejects play if card is played twice', () => {
        const round = makeRound();

        const duplicatedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: [duplicatedCardId, duplicatedCardId],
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
            playedCardIds: ['hearts-8', 'hearts-10'],
        });

        expect(error).toBe("Cards don't match in rank");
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
            playedCardIds: [playedCardId],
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
            playedCardIds: ['hearts-8', 'leaves-8'],
        });

        expect(error).toBe(null);
    });

    test('rejects play if card matches neither suit nor rank', () => {
        const round = makeRound({
            playPile: [card('bells-9')],
            currentSuit: 'bells',
        });

        const playedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: [playedCardId],
        });

        expect(error).toBe(`${playedCardId} doesn't match the table`);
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
            playedCardIds: ['acorns-ober'],
            chosenSuit: 'leaves',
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
            playedCardIds: ['bells-8'],
        });

        expect(error).toBe(null);
    });

    test('rejects play matching the ober suit instead of the chosen suit', () => {
        const round = makeRound({
            playPile: [card('hearts-ober')],
            currentSuit: 'bells',
        });

        const playedCardId = 'hearts-8';
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: [playedCardId],
        });

        expect(error).toBe(`${playedCardId} doesn't match the table`);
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
            playedCardIds: ['hearts-ober'],
        });

        expect(error).toBe('Choose a suit for the ober');
    });

    test('rejects a chosen suit on a non-ober card', () => {
        const round = makeRound();

        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
            chosenSuit: 'acorns',
        });

        expect(error).toBe('Only the ober can change the suit');
    });

    test('rejects non-7 cards if draws are pending', () => {
        const round = makeRound({
            playPile: [card('bells-7')],
            pending: {
                type: 'draws',
                count: 3,
            },
            currentSuit: 'bells',
            hands: {
                a: [card('hearts-ober')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        // an ober is otherwise always playable
        const error = getMoveError(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-ober'],
            chosenSuit: 'leaves',
        });

        expect(error).toBe('Play 7 or draw');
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
            playedCardIds: ['leaves-7'],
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
            playedCardIds: ['hearts-8'],
        });

        expect(error).toBe('Play ace or skip');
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
            playedCardIds: ['hearts-ace'],
        });

        expect(error).toBe(null);
    });
});

describe('applyMove', () => {
    test('returns the error for an invalid move', () => {
        const round = makeRound();

        const result = applyMove(round, {
            playerId: 'b',
            type: 'skip',
        });

        expect(result).toEqual({ ok: false, error: 'Not your turn' });
    });

    test.each<Move>([
        { playerId: 'a', type: 'play', playedCardIds: ['hearts-8'] },
        { playerId: 'a', type: 'draw' },
    ])('$type does not mutate the original state', (move) => {
        // empty draw pile, so draw has to reshuffle the play pile
        const round = makeRound({
            drawPile: [],
            playPile: [card('leaves-9'), card('hearts-9')],
        });
        const roundBefore = structuredClone(round);

        applyMove(round, move);

        expect(round).toEqual(roundBefore);
    });

    test('play moves a card from the hand to the play pile', () => {
        const round = makeRound();

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(result).toMatchObject(
            okRound({
                hands: { a: [] },
                playPile: [card('hearts-9'), card('hearts-8')],
            }),
        );
    });

    test('play passes the turn to the next player', () => {
        const round = makeRound();

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(result).toMatchObject(
            okRound({
                currentPlayerIndex: 1,
            }),
        );
    });

    test('play stacks several cards in order, the last sets the suit', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('leaves-8')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8', 'leaves-8'],
        });

        expect(result).toMatchObject(
            okRound({
                hands: { a: [] },
                playPile: [card('hearts-9'), card('hearts-8'), card('leaves-8')],
                currentSuit: 'leaves',
            }),
        );
    });

    test('ober sets the current suit to the chosen suit', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-ober')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-ober'],
            chosenSuit: 'bells',
        });

        expect(result).toMatchObject(
            okRound({
                currentSuit: 'bells',
            }),
        );
    });

    test('7 adds to pending draws', () => {
        const round = makeRound({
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

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['leaves-7'],
        });

        expect(result).toMatchObject(
            okRound({
                pending: { type: 'draws', count: 6 },
            }),
        );
    });

    test('several 7s add 3 draws each', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-7'), card('leaves-7')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-7', 'leaves-7'],
        });

        expect(result).toMatchObject(
            okRound({
                pending: { type: 'draws', count: 6 },
            }),
        );
    });

    test('several aces add a skip each', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-ace'), card('leaves-ace')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-ace', 'leaves-ace'],
        });

        expect(result).toMatchObject(
            okRound({
                pending: { type: 'skips', count: 2 },
            }),
        );
    });

    test('ace played by a skipped player passes the skip', () => {
        const round = makeRound({
            playPile: [card('bells-ace')],
            currentSuit: 'bells',
            pending: {
                type: 'skips',
                count: 2,
            },
            hands: {
                a: [card('hearts-ace')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-ace'],
        });

        expect(result).toMatchObject(
            okRound({
                pending: { type: 'skips', count: 2 },
                currentPlayerIndex: 1,
            }),
        );
    });

    test('draw takes one card if no draws are pending', () => {
        const round = makeRound();

        const result = applyMove(round, {
            playerId: 'a',
            type: 'draw',
        });

        expect(result).toMatchObject(
            okRound({
                hands: { a: [card('hearts-8'), card('leaves-10')] },
                drawPile: [],
                currentPlayerIndex: 1,
            }),
        );
    });

    test('draw takes all pending draws and clears them', () => {
        const round = makeRound({
            drawPile: [card('leaves-10'), card('leaves-king'), card('acorns-king')],
            playPile: [card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 3,
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'draw',
        });

        assert(result.ok);
        expect(result.round.hands.a).toHaveLength(4);
        expect(result).toMatchObject(
            okRound({
                hands: {
                    a: expect.arrayContaining([
                        card('hearts-8'),
                        card('leaves-10'),
                        card('leaves-king'),
                        card('acorns-king'),
                    ]),
                },
                drawPile: [],
                pending: null,
                currentPlayerIndex: 1,
            }),
        );
    });

    test('draw reshuffles the play pile when the draw pile runs out', () => {
        const round = makeRound({
            drawPile: [card('leaves-10')],
            playPile: [card('hearts-9'), card('leaves-9'), card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 3,
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'draw',
        });

        // the reshuffled cards are in random order
        assert(result.ok);
        expect(result.round.hands.a).toHaveLength(4);
        expect(result).toMatchObject(
            okRound({
                hands: {
                    a: expect.arrayContaining([
                        card('hearts-8'),
                        card('leaves-10'),
                        card('hearts-9'),
                        card('leaves-9'),
                    ]),
                },
                drawPile: [],
                playPile: [card('bells-7')],
            }),
        );
    });

    test('draw stops when cards run out before pending draws', () => {
        const round = makeRound({
            drawPile: [card('leaves-10')],
            playPile: [card('hearts-9'), card('bells-7')],
            currentSuit: 'bells',
            pending: {
                type: 'draws',
                count: 6,
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'draw',
        });

        expect(result).toMatchObject(
            okRound({
                hands: {
                    a: [card('hearts-8'), card('leaves-10'), card('hearts-9')],
                },
                drawPile: [],
                playPile: [card('bells-7')],
                pending: null,
                currentPlayerIndex: 1,
            }),
        );
    });

    test('skip uses up one pending skip', () => {
        const round = makeRound({
            playPile: [card('bells-ace')],
            currentSuit: 'bells',
            pending: {
                type: 'skips',
                count: 2,
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(result).toMatchObject(
            okRound({
                pending: { type: 'skips', count: 1 },
                currentPlayerIndex: 1,
            }),
        );
    });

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

        const result = applyMove(round, {
            playerId: 'a',
            type: 'skip',
        });

        expect(result).toMatchObject(
            okRound({
                pending: null,
                currentPlayerIndex: 1,
            }),
        );
    });

    test('turn skips players with no cards left', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('hearts-10')],
                b: [],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(result).toMatchObject(
            okRound({
                currentPlayerIndex: 2,
            }),
        );
    });

    test('playing the last card appends the player to winnerIds', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [],
                c: [card('acorns-8')],
            },
            winnerIds: ['b'],
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(result).toMatchObject(okRound({ winnerIds: ['b', 'a'] }));
    });

    test('playing a card with cards left does not change winnerIds', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('hearts-10')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-8'],
        });

        expect(result).toMatchObject(okRound({ winnerIds: [] }));
    });

    test('turn wraps around from the last player to the first', () => {
        const round = makeRound({
            currentPlayerIndex: 2,
        });

        const result = applyMove(round, {
            playerId: 'c',
            type: 'draw',
        });

        expect(result).toMatchObject(
            okRound({
                currentPlayerIndex: 0,
            }),
        );
    });
});

describe('createRound', () => {
    test('deals the cards to the players, play pile and the draw pile', () => {
        const round = createRound(
            [
                { id: 'a', cardsToDeal: 5 },
                { id: 'b', cardsToDeal: 3 },
            ],
            'a',
            SLOVAK_RULES,
        );

        expect(round.hands.a).toHaveLength(5);
        expect(round.hands.b).toHaveLength(3);
        expect(round.playPile).toHaveLength(1);
        expect(round.drawPile).toHaveLength(23);
    });

    test('deals every card of the deck exactly once', () => {
        const round = createRound(
            [
                { id: 'a', cardsToDeal: 5 },
                { id: 'b', cardsToDeal: 3 },
            ],
            'a',
            SLOVAK_RULES,
        );

        const allCards = [...round.hands.a, ...round.hands.b, ...round.playPile, ...round.drawPile];
        const uniqueIds = new Set(allCards.map((card) => card.id));

        expect(uniqueIds.size).toBe(32);
    });

    test('starts with the starting player and the suit of the top card', () => {
        const round = createRound(
            [
                { id: 'a', cardsToDeal: 5 },
                { id: 'b', cardsToDeal: 3 },
            ],
            'b',
            SLOVAK_RULES,
        );

        expect(round).toMatchObject({
            playersOrder: ['a', 'b'],
            currentPlayerIndex: 1,
            currentSuit: round.playPile[0].suit,
        });
    });

    test('throws if the starting player is not in the round', () => {
        expect(() => createRound([{ id: 'a', cardsToDeal: 5 }], 'x', SLOVAK_RULES)).toThrow(
            'Starting player x is not in the round',
        );
    });

    test('throws if there are not enough cards to deal', () => {
        const players = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, cardsToDeal: 7 }));

        expect(() => createRound(players, 'a', SLOVAK_RULES)).toThrow(
            'Not enough cards in the deck',
        );
    });

    test('throws if no card is left for the play pile', () => {
        const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, cardsToDeal: 8 }));

        expect(() => createRound(players, 'a', SLOVAK_RULES)).toThrow('No cards left in the deck');
    });
});

describe('findLoserId', () => {
    test('returns null when all players have cards', () => {
        const round = makeRound();

        expect(findLoserId(round)).toBe(null);
    });

    test('returns null when more than one have cards', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [],
                c: [card('acorns-8')],
            },
        });

        expect(findLoserId(round)).toBe(null);
    });

    test('returns the only player with cards left', () => {
        const round = makeRound({
            hands: {
                a: [],
                b: [card('bells-8')],
                c: [],
            },
        });

        expect(findLoserId(round)).toBe('b');
    });
});

describe('getRoundView', () => {
    test('lists only the playable cards from my hand', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8'), card('leaves-9'), card('acorns-10')],
                b: [card('bells-8')],
                c: [card('acorns-8')],
            },
        });

        const view = getRoundView(round, 'a');

        expect(view.playableCardIds).toHaveLength(2);
        expect(view).toMatchObject({
            playableCardIds: expect.arrayContaining(['hearts-8', 'leaves-9']),
        });
    });

    test('lists no playable cards if it is not my turn', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [card('hearts-10')],
                c: [card('acorns-8')],
            },
        });

        const view = getRoundView(round, 'b');

        expect(view).toMatchObject({
            playableCardIds: [],
        });
    });

    test('lists no playable cards if the round is over', () => {
        const round = makeRound({
            hands: {
                a: [card('hearts-8')],
                b: [],
                c: [],
            },
            loserId: 'a',
        });

        const view = getRoundView(round, 'a');

        expect(view).toMatchObject({
            playableCardIds: [],
        });
    });
});

describe('removePlayer', () => {
    function currentPlayerId(round: RoundState): string {
        return round.playersOrder[round.currentPlayerIndex];
    }

    test('shuffles their hand into the draw pile and removes them', () => {
        const round = removePlayer(makeRound(), 'b');

        expect(round.playersOrder).toEqual(['a', 'c']);
        expect(round.hands).not.toHaveProperty('b');
        expect(round.drawPile).toHaveLength(2);
        expect(round.drawPile).toEqual(
            expect.arrayContaining([card('leaves-10'), card('bells-8')]),
        );
    });

    test('on their turn, the next player takes it and the pending effect passes on', () => {
        const pending = { type: 'draws', count: 3 } as const;
        const round = removePlayer(makeRound({ pending }), 'a');

        expect(currentPlayerId(round)).toBe('b');
        expect(round.pending).toEqual(pending);
    });

    test('on their turn, players with no cards are skipped', () => {
        const round = removePlayer(
            makeRound({ hands: { a: [card('hearts-8')], b: [], c: [card('acorns-8')] } }),
            'a',
        );

        expect(currentPlayerId(round)).toBe('c');
    });

    test('on their turn as the last seat, the turn wraps around to the first', () => {
        const round = removePlayer(makeRound({ currentPlayerIndex: 2 }), 'c');

        expect(currentPlayerId(round)).toBe('a');
    });

    test('keeps the current player when someone before them is removed', () => {
        const round = removePlayer(makeRound({ currentPlayerIndex: 2 }), 'a');

        expect(currentPlayerId(round)).toBe('c');
    });

    test('keeps the current player when someone after them is removed', () => {
        const round = removePlayer(makeRound(), 'c');

        expect(currentPlayerId(round)).toBe('a');
    });

    test('removes a player who has no cards left', () => {
        const round = removePlayer(
            makeRound({ hands: { a: [card('hearts-8')], b: [], c: [card('acorns-8')] } }),
            'b',
        );

        expect(round.playersOrder).toEqual(['a', 'c']);
        expect(round.drawPile).toHaveLength(1);
    });

    test('the leaver loses the round when only one player with cards is left', () => {
        const round = removePlayer(
            makeRound({ hands: { a: [card('hearts-8')], b: [card('bells-8')], c: [] } }),
            'a',
        );

        expect(round.loserId).toBe('a');
    });

    test('throws if the player is not in the round', () => {
        expect(() => removePlayer(makeRound(), 'x')).toThrow('Player x is not in the round');
    });
});

describe('custom rules', () => {
    const CUSTOM_RULES: Rules = {
        startingCards: 4,
        drawRank: '10',
        drawCount: 2,
        skipRank: 'king',
        suitChangerRank: 'unter',
    };

    // top card hearts-9, a plays first
    function makeCustomRound(handA: Card[], overrides: Partial<RoundState> = {}): RoundState {
        return makeRound({
            rules: CUSTOM_RULES,
            hands: { a: handA, b: [card('bells-8')], c: [card('acorns-8')] },
            ...overrides,
        });
    }

    test('the draw rank adds drawCount draws per card', () => {
        const round = makeCustomRound([card('hearts-10')]);

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-10'],
        });

        expect(result).toMatchObject(okRound({ pending: { type: 'draws', count: 2 } }));
    });

    test('the skip rank skips the next player', () => {
        const round = makeCustomRound([card('hearts-king')]);

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['hearts-king'],
        });

        expect(result).toMatchObject(okRound({ pending: { type: 'skips', count: 1 } }));
    });

    test.each<Card['id']>(['hearts-7', 'hearts-ace'])('%s has no effect', (cardId) => {
        const round = makeCustomRound([card(cardId)]);

        const result = applyMove(round, { playerId: 'a', type: 'play', playedCardIds: [cardId] });

        expect(result).toMatchObject(okRound({ pending: null }));
    });

    test('only the suit changer rank goes on any card', () => {
        const round = makeCustomRound([card('bells-unter'), card('bells-ober')]);

        expect(getRoundView(round, 'a').playableCardIds).toEqual(['bells-unter']);
    });

    test('the suit changer rank sets the chosen suit', () => {
        const round = makeCustomRound([card('bells-unter')]);

        const result = applyMove(round, {
            playerId: 'a',
            type: 'play',
            playedCardIds: ['bells-unter'],
            chosenSuit: 'leaves',
        });

        expect(result).toMatchObject(okRound({ currentSuit: 'leaves' }));
    });

    test('pending draws can only be answered with the draw rank', () => {
        const round = makeCustomRound([card('leaves-10'), card('leaves-7')], {
            playPile: [card('hearts-10')],
            pending: { type: 'draws', count: 2 },
        });

        expect(getRoundView(round, 'a').playableCardIds).toEqual(['leaves-10']);
    });
});
