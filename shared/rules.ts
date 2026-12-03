import type { Rank } from './deck.ts';

export interface Rules {
    startingCards: number;
    drawRank: Rank;
    drawCount: number;
    skipRank: Rank;
    suitChangerRank: Rank;
}

export const SLOVAK_RULES: Rules = {
    startingCards: 5,
    drawRank: '7',
    drawCount: 3,
    skipRank: 'ace',
    suitChangerRank: 'ober',
};
