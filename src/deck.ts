const SUITS = ['hearts', 'leaves', 'bells', 'acorns'] as const;
export type Suit = (typeof SUITS)[number];

const RANKS = ['7', '8', '9', '10', 'unter', 'ober', 'king', 'ace'] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
    suit: Suit;
    rank: Rank;
    id: `${Suit}-${Rank}`;
}

type Deck = Card[];

export function createDeck(): Deck {
    const cards: Card[] = [];

    for (const suit of SUITS) {
        for (const rank of RANKS) {
            cards.push({
                suit,
                rank,
                id: `${suit}-${rank}`,
            });
        }
    }

    return cards;
}
