import type { Rank, Suit } from '../../shared/deck';

// positions are measured inside the top half of the card:
// x goes from 0 (left edge) to 90 (right edge), y from 0 (top border) to 66 (the middle divider line),
// these are not pixels: the numbers are the same on every card size, 90 is always the right edge

// a suit on the card: (x, y) is its centre, tilt is in degrees
export type SuitSpot = { x: number; y: number; size: number; tilt?: number; mirrored?: boolean };

export function getSuitSpots(rank: Rank, suit: Suit): SuitSpot[] {
    switch (rank) {
        case 'unter':
        case 'ober':
        case 'king':
            return [FACE_CARD_SUITS[rank]];
        case 'ace':
            return [ACE_SUIT, mirror(ACE_SUIT)];
        default:
            return getNumberCardSuits(rank, suit);
    }
}

// the same spot on the other side of the 90-wide box, flipped
function mirror(spot: SuitSpot): SuitSpot {
    return { ...spot, x: 90 - spot.x, mirrored: true };
}

// face cards: the ober and the king hold their suit high, the unter low
const HIGH_FACE_CARD_SUIT = { x: 17, y: 12, size: 18 };
const FACE_CARD_SUITS = {
    ober: HIGH_FACE_CARD_SUIT,
    king: HIGH_FACE_CARD_SUIT,
    unter: { ...HIGH_FACE_CARD_SUIT, y: 53 },
};

// aces: the left corner suit, the right one is its mirror
const ACE_SUIT = { x: 21, y: 35, size: 30, tilt: -35 };

// number cards: the y of each suit in an outer column and in the middle one,
const COLUMNS = {
    '7': { outer: [45, 34, 23], middle: [16] },
    '8': { outer: [50, 39, 28, 17], middle: [] },
    '9': { outer: [45, 34, 23], middle: [38, 27, 16] },
    '10': { outer: [50, 39, 28, 17], middle: [39, 28] },
};

// leaves and acorns lie on their side in the outer columns and differ on 9 and 10
const SIDEWAYS_COLUMNS = {
    ...COLUMNS,
    '9': { outer: [50, 39, 28, 17], middle: [16] },
    '10': { outer: [52, 43, 34, 25, 16], middle: [] },
};

const LEFT_COLUMN_X = 21; // the right column is its mirror
const MIDDLE_COLUMN_X = 45;

function getNumberCardSuits(rank: keyof typeof COLUMNS, suit: Suit): SuitSpot[] {
    const sideways = suit === 'leaves' || suit === 'acorns';
    const { outer, middle } = (sideways ? SIDEWAYS_COLUMNS : COLUMNS)[rank];
    const size = sideways ? 20 : 16; // narrower lying down, so it can be bigger

    const left = outer.map((y) => ({ x: LEFT_COLUMN_X, y, size, tilt: sideways ? -90 : 0 }));
    const centre = middle.map((y) => ({ x: MIDDLE_COLUMN_X, y, size }));
    return [...left, ...centre, ...left.map(mirror)];
}
