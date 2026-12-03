export const SUITS = ['hearts', 'leaves', 'bells', 'acorns'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['7', '8', '9', '10', 'unter', 'ober', 'king', 'ace'] as const;
export type Rank = (typeof RANKS)[number];

export interface Card {
    suit: Suit;
    rank: Rank;
    id: `${Suit}-${Rank}`;
}

export type Deck = Card[];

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

export function shuffleCards(cards: Deck): Deck {
    const shuffledCards = [...cards];
    // Fisher-Yates
    for (let i = shuffledCards.length - 1; i > 0; i--) {
        const randomIndex = Math.floor(Math.random() * (i + 1));
        [shuffledCards[randomIndex], shuffledCards[i]] = [
            shuffledCards[i],
            shuffledCards[randomIndex],
        ];
    }
    return shuffledCards;
}
