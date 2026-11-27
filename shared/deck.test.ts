import { describe, expect, test } from 'vitest';
import { createDeck, shuffleCards } from './deck.ts';

describe('createDeck', () => {
    test('creates 32 unique cards', () => {
        const deck = createDeck();

        const uniqueIds = new Set(deck.map((card) => card.id));

        expect(deck).toHaveLength(32);
        expect(uniqueIds.size).toBe(32);
    });

    test('creates 8 cards of each suit', () => {
        const deck = createDeck();

        for (const suit of ['hearts', 'leaves', 'bells', 'acorns']) {
            expect(deck.filter((card) => card.suit === suit)).toHaveLength(8);
        }
    });

    test('creates 4 cards of each rank', () => {
        const deck = createDeck();

        for (const rank of ['7', '8', '9', '10', 'unter', 'ober', 'king', 'ace']) {
            expect(deck.filter((card) => card.rank === rank)).toHaveLength(4);
        }
    });

    test('builds the card id from its suit and rank', () => {
        const deck = createDeck();

        for (const card of deck) {
            expect(card.id).toBe(`${card.suit}-${card.rank}`);
        }
    });
});

describe('shuffleCards', () => {
    test('returns the same cards', () => {
        const deck = createDeck();

        const shuffled = shuffleCards(deck);

        expect(shuffled).toHaveLength(32);
        expect(shuffled).toEqual(expect.arrayContaining(deck));
    });

    test('changes the order of the cards', () => {
        const deck = createDeck();

        const shuffled = shuffleCards(deck);

        // the chance of keeping all 32 cards in place is 1 in 32!
        expect(shuffled).not.toEqual(deck);
    });

    test('does not mutate the original cards', () => {
        const deck = createDeck();

        shuffleCards(deck);

        expect(deck).toEqual(createDeck());
    });
});
