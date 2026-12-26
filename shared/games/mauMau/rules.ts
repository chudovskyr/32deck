import type { Rank } from '../../deck.ts';

export interface Rules {
    startingCards: number;
    drawRank: Rank;
    drawCount: number;
    skipRank: Rank;
    suitChangerRank: Rank;
}

export function isSameRules(a: Rules, b: Rules): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}

// 5 players × 6 cards + 1 on the table still fits in the 32-card deck
export const MAX_STARTING_CARDS = 6;
export const MAX_DRAW_COUNT = 30;

export const SLOVAK_RULES: Rules = {
    startingCards: 5,
    drawRank: '7',
    drawCount: 3,
    skipRank: 'ace',
    suitChangerRank: 'ober',
};

export const CZECH_RULES: Rules = {
    startingCards: 4,
    drawRank: '7',
    drawCount: 2,
    skipRank: 'ace',
    suitChangerRank: 'ober',
};

export const RULES_PRESETS: Record<string, Rules> = {
    slovak: SLOVAK_RULES,
    czech: CZECH_RULES,
};
