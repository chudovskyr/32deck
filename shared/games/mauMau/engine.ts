import { createDeck, shuffleCards, type Card, type Suit } from '../../deck.ts';
import type { Result } from '../../result.ts';
import type { Rules } from './rules.ts';

// count is always >= 1
export type Pending = { type: 'draws' | 'skips'; count: number };

export interface RoundState {
    rules: Rules;
    playersOrder: string[]; // seat order, copied from the game when the round starts
    currentPlayerIndex: number;
    hands: Record<string, Card[]>; // player id - hand

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;

    pending: Pending | null;
    winnerIds: string[]; // players with no cards left, in the order they got rid of them
    loserId: string | null; // set when the round ends
}

export interface RoundView {
    rules: Rules;
    myId: string;
    myHand: Card[];

    drawPileLength: number;
    playPileTop: Card[]; // last few played cards, top card last
    currentSuit: Suit;
    currentPlayerId: string;
    winnerIds: string[];

    pending: Pending | null;
    playableCardIds: string[]; // cards from my hand that can go on the table now, empty if not my turn
    canDraw: boolean;
    canSkip: boolean;
}

export type Move = { playerId: string } & (
    | { type: 'play'; playedCardIds: string[]; chosenSuit?: Suit }
    | { type: 'draw' }
    | { type: 'skip' }
);

export function createRound(
    roundPlayers: { id: string; cardsToDeal: number }[],
    startingPlayerId: string,
    rules: Rules,
): RoundState {
    if (!roundPlayers.find((player) => player.id === startingPlayerId)) {
        throw new Error(`Starting player ${startingPlayerId} is not in the round`);
    }

    const deck = shuffleCards(createDeck());

    const playersOrder: string[] = [];
    const hands: Record<string, Card[]> = {};

    for (const roundPlayer of roundPlayers) {
        const { id, cardsToDeal } = roundPlayer;
        playersOrder.push(id);

        if (cardsToDeal > deck.length) {
            throw new Error('Not enough cards in the deck');
        }
        hands[id] = deck.splice(0, cardsToDeal);
    }

    if (!deck.length) {
        throw new Error('No cards left in the deck');
    }
    const playPile = [deck.pop()!];
    const topCard = playPile[0];

    return {
        rules,
        playPile,
        drawPile: deck,
        currentSuit: topCard.suit,

        playersOrder,
        hands,
        currentPlayerIndex: playersOrder.indexOf(startingPlayerId),

        // the starting card's effect applies to the first player
        pending: getPendingAfterPlay({ playedCards: [topCard], pendingBefore: null, rules }),
        winnerIds: [],
        loserId: null,
    };
}

// the round is over when only one player has cards left
export function findLoserId(round: RoundState): string | null {
    const playersWithCards = round.playersOrder.filter((id) => round.hands[id].length > 0);
    return playersWithCards.length === 1 ? playersWithCards[0] : null;
}

export function getRoundView(state: RoundState, playerId: string): RoundView {
    const {
        rules,
        playPile,
        drawPile,
        currentSuit,
        hands,
        currentPlayerIndex,
        playersOrder,
        pending,
        winnerIds,
    } = state;
    const isMyTurn = !state.loserId && playersOrder[currentPlayerIndex] === playerId;

    return {
        rules,
        myId: playerId,
        myHand: hands[playerId],
        drawPileLength: drawPile.length,
        playPileTop: playPile.slice(-5),
        currentSuit,
        currentPlayerId: playersOrder[currentPlayerIndex],
        winnerIds,
        pending,
        playableCardIds: isMyTurn
            ? hands[playerId].filter((card) => isPlayable(card, state)).map((card) => card.id)
            : [],
        canDraw: !getMoveError(state, { playerId, type: 'draw' }),
        canSkip: !getMoveError(state, { playerId, type: 'skip' }),
    };
}

// can this card go on the table
function isPlayable(card: Card, { rules, playPile, currentSuit, pending }: RoundState): boolean {
    const topCard = playPile.at(-1)!;

    if (pending?.type === 'draws') {
        return card.rank === rules.drawRank;
    }
    if (pending?.type === 'skips') {
        return card.rank === rules.skipRank;
    }
    return (
        card.rank === rules.suitChangerRank ||
        card.suit === currentSuit ||
        card.rank === topCard.rank
    );
}

function getPendingAfterPlay({
    playedCards,
    pendingBefore,
    rules,
}: {
    playedCards: Card[];
    pendingBefore: Pending | null;
    rules: Rules;
}): Pending | null {
    const { rank } = playedCards[0];

    if (rank === rules.drawRank) {
        const drawsSoFar = pendingBefore?.type === 'draws' ? pendingBefore.count : 0;
        return { type: 'draws', count: drawsSoFar + playedCards.length * rules.drawCount };
    }
    if (rank === rules.skipRank) {
        const skipsLeft = pendingBefore?.type === 'skips' ? pendingBefore.count - 1 : 0;
        return { type: 'skips', count: skipsLeft + playedCards.length };
    }
    return null;
}

function hasCardsToDraw({ drawPile, playPile }: RoundState): boolean {
    return drawPile.length > 0 || playPile.length > 1;
}

// validate move
export function getMoveError(state: RoundState, move: Move): string | null {
    const { rules, playersOrder, currentPlayerIndex, hands, pending } = state;
    const currentPlayerId = playersOrder[currentPlayerIndex];
    const hand = hands[currentPlayerId];

    if (state.loserId) {
        return 'Round is over';
    }

    if (move.playerId !== currentPlayerId) {
        return 'Not your turn';
    }

    if (move.type === 'skip') {
        if (pending?.type === 'skips') {
            return null;
        }
        if (hasCardsToDraw(state)) {
            return "Can't skip, you can still draw";
        }
        const hasPlayableCards = hand.some((card) => isPlayable(card, state));
        return hasPlayableCards ? "Can't skip, you have a playable card" : null;
    }

    if (move.type === 'draw') {
        if (pending?.type === 'skips') {
            return `Play ${rules.skipRank} or skip`;
        }
        if (!hasCardsToDraw(state)) {
            return 'No cards left to draw';
        }
        return null;
    }

    const { playedCardIds } = move;

    if (!playedCardIds.length) {
        return 'No cards played';
    }

    const playedCards: Card[] = [];
    for (const id of playedCardIds) {
        const foundCard = hand.find((c) => c.id === id);
        if (!foundCard) {
            return `${id} not in hand`;
        }
        if (playedCards.includes(foundCard)) {
            return `${id} played twice`;
        }
        playedCards.push(foundCard);
    }

    // only the first card has to match the table, the rest share its rank
    const [firstCard] = playedCards;

    if (playedCards.some((card) => card.rank !== firstCard.rank)) {
        return "Cards don't match in rank";
    }

    if (!isPlayable(firstCard, state)) {
        if (pending?.type === 'draws') {
            return `Play ${rules.drawRank} or draw`;
        }
        if (pending?.type === 'skips') {
            return `Play ${rules.skipRank} or skip`;
        }
        return `${firstCard.id} doesn't match the table`;
    }

    const changesSuit = firstCard.rank === rules.suitChangerRank;
    if (changesSuit && !move.chosenSuit) {
        return `Choose a suit for the ${rules.suitChangerRank}`;
    }
    if (!changesSuit && move.chosenSuit) {
        return `Only the ${rules.suitChangerRank} can change the suit`;
    }

    return null;
}

export function applyMove(state: RoundState, move: Move): Result<{ round: RoundState }> {
    const error = getMoveError(state, move);
    if (error) {
        return { ok: false, error };
    }

    const newRound = applyValidMove(structuredClone(state), move);
    newRound.loserId = findLoserId(newRound);
    return { ok: true, round: newRound };
}

function applyValidMove(state: RoundState, move: Move): RoundState {
    switch (move.type) {
        case 'draw':
            return applyDraw(state);
        case 'skip':
            return applySkip(state);
        case 'play':
            return applyPlay(state, move);
        default:
            assertNever(move);
    }
}

export function removePlayer(state: RoundState, playerId: string): RoundState {
    const { playersOrder, currentPlayerIndex } = state;
    if (!playersOrder.includes(playerId)) {
        throw new Error(`Player ${playerId} is not in the round`);
    }

    const { [playerId]: leftHand, ...hands } = state.hands;
    const round: RoundState = {
        ...state,
        hands,
        playersOrder: playersOrder.filter((id) => id !== playerId),
        drawPile: shuffleCards([...state.drawPile, ...leftHand]),
    };

    // the round is over, nobody is on turn anymore
    if (state.loserId) {
        return { ...round, currentPlayerIndex: 0 };
    }

    const isTheirTurn = playersOrder[currentPlayerIndex] === playerId;
    const nextPlayerId = playersOrder[isTheirTurn ? getNextPlayerIndex(state) : currentPlayerIndex];
    const isRoundOver = findLoserId(round) !== null;
    return {
        ...round,
        currentPlayerIndex: round.playersOrder.indexOf(nextPlayerId),
        // leaving ended the round, so the leaver loses
        loserId: isRoundOver ? playerId : null,
    };
}

function getNextPlayerIndex(state: RoundState): number {
    const { playersOrder, currentPlayerIndex, hands } = state;

    for (let step = 1; step <= playersOrder.length; step++) {
        const index = (currentPlayerIndex + step) % playersOrder.length;
        if (hands[playersOrder[index]].length > 0) {
            return index;
        }
    }

    throw new Error('No player has cards left');
}

// mutates state, only call on the clone from applyMove
function applyDraw(state: RoundState): RoundState {
    const { drawPile, currentPlayerIndex, hands, playersOrder, playPile, pending } = state;

    const hand = hands[playersOrder[currentPlayerIndex]];

    const cardsToDraw = pending?.type === 'draws' ? pending.count : 1;

    // refill before each card, a draw card can empty the draw pile midway
    for (let i = 0; i < cardsToDraw; i++) {
        if (!hasCardsToDraw(state)) {
            break;
        }
        if (!drawPile.length) {
            const newDrawPile = playPile.splice(0, playPile.length - 1);
            drawPile.push(...shuffleCards(newDrawPile));
        }
        hand.push(drawPile.pop()!);
    }

    return {
        ...state,
        pending: null,
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

// mutates state, only call on the clone from applyMove
function applySkip(state: RoundState): RoundState {
    const { pending } = state;
    return {
        ...state,
        pending:
            pending?.type === 'skips' && pending.count > 1
                ? { type: 'skips', count: pending.count - 1 }
                : null,
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

// mutates state, only call on the clone from applyMove
function applyPlay(state: RoundState, move: Extract<Move, { type: 'play' }>): RoundState {
    const { rules, currentPlayerIndex, hands, playersOrder, playPile, pending } = state;
    const { playedCardIds } = move;

    const playerId = playersOrder[currentPlayerIndex];
    const hand = hands[playerId];

    const playedCards: Card[] = [];
    for (const cardId of playedCardIds) {
        const cardIndex = hand.findIndex((card) => card.id === cardId);
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found`);
        }
        const [cardToPlay] = hand.splice(cardIndex, 1);
        playedCards.push(cardToPlay);
    }
    playPile.push(...playedCards);

    const topCard = playPile.at(-1)!;

    return {
        ...state,
        currentSuit: move.chosenSuit ?? topCard.suit,
        pending: getPendingAfterPlay({ playedCards, pendingBefore: pending, rules }),
        currentPlayerIndex: getNextPlayerIndex(state),
        winnerIds: hand.length === 0 ? [...state.winnerIds, playerId] : state.winnerIds,
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}
