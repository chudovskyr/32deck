import { createDeck, shuffleCards, type Card, type Rank, type Suit } from './deck.ts';
import type { Result } from './result.ts';

// count is always >= 1
export type Pending = { type: 'draws' | 'skips'; count: number };

export interface RoundState {
    playersOrder: string[]; // seat order, copied from the game when the round starts
    currentPlayerIndex: number;
    hands: Record<string, Card[]>; // player id - hand

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;

    pending: Pending | null;
    loserId: string | null; // set when the round ends
}

export interface RoundView {
    myId: string;
    myHand: Card[];

    drawPileLength: number;
    playPileTop: Card[]; // last few played cards, top card last
    currentSuit: Suit;
    currentPlayerId: string;

    pending: Pending | null;
    playableCardIds: string[]; // cards from my hand that can go on the table now, empty if not my turn
    canDraw: boolean;
    canSkip: boolean;
}

export type Move = { playerId: string } & (
    | { type: 'play'; playedCardsIds: string[]; chosenSuit?: Suit }
    | { type: 'draw' }
    | { type: 'skip' }
);

export function createRound(
    roundPlayers: { id: string; cardsToDeal: number }[],
    startingPlayerId: string,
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
        playPile,
        drawPile: deck,
        currentSuit: topCard.suit,

        playersOrder,
        hands,
        currentPlayerIndex: playersOrder.indexOf(startingPlayerId),

        // the starting card's effect applies to the first player
        pending: getPending(topCard.rank, 1, null),
        loserId: null,
    };
}

// the round is over when only one player has cards left
export function findLoserId(round: RoundState): string | null {
    const playersWithCards = round.playersOrder.filter((id) => round.hands[id].length > 0);
    return playersWithCards.length === 1 ? playersWithCards[0] : null;
}

export function getRoundView(state: RoundState, playerId: string): RoundView {
    const { playPile, drawPile, currentSuit, hands, currentPlayerIndex, playersOrder, pending } =
        state;
    const topCard = playPile.at(-1)!;
    const isMyTurn = !state.loserId && playersOrder[currentPlayerIndex] === playerId;

    return {
        myId: playerId,
        myHand: hands[playerId],
        drawPileLength: drawPile.length,
        playPileTop: playPile.slice(-3),
        currentSuit,
        currentPlayerId: playersOrder[currentPlayerIndex],
        pending,
        playableCardIds: isMyTurn
            ? hands[playerId]
                  .filter((card) => isPlayable({ card, topCard, currentSuit, pending }))
                  .map((card) => card.id)
            : [],
        canDraw: !getMoveError(state, { playerId, type: 'draw' }),
        canSkip: !getMoveError(state, { playerId, type: 'skip' }),
    };
}

// can this card go on the table
function isPlayable({
    card,
    topCard,
    currentSuit,
    pending,
}: {
    card: Card;
    topCard: Card;
    currentSuit: Suit;
    pending: Pending | null;
}): boolean {
    if (pending?.type === 'draws') {
        return card.rank === '7';
    }
    if (pending?.type === 'skips') {
        return card.rank === 'ace';
    }
    return card.rank === 'ober' || card.suit === currentSuit || card.rank === topCard.rank;
}

// pending effect after `cardsCount` cards of `rank` are played on top of `prev`
function getPending(rank: Rank, cardsCount: number, prev: Pending | null): Pending | null {
    if (rank === '7') {
        const prevDraws = prev?.type === 'draws' ? prev.count : 0;
        return { type: 'draws', count: prevDraws + 3 * cardsCount };
    }
    if (rank === 'ace') {
        // a skipped player who plays aces isn't skipped, the remaining skips carry on
        const prevSkips = prev?.type === 'skips' ? prev.count - 1 : 0;
        return { type: 'skips', count: prevSkips + cardsCount };
    }
    return null;
}

function hasCardsToDraw({ drawPile, playPile }: RoundState): boolean {
    return drawPile.length > 0 || playPile.length > 1;
}

// validate move
export function getMoveError(state: RoundState, move: Move): string | null {
    const { playersOrder, currentPlayerIndex, hands, playPile, currentSuit, pending } = state;
    const currentPlayerId = playersOrder[currentPlayerIndex];
    const hand = hands[currentPlayerId];
    const topCard = playPile.at(-1)!;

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
        const hasPlayableCards = hand.some((card) =>
            isPlayable({ card, topCard, currentSuit, pending }),
        );
        return hasPlayableCards ? "Can't skip, you have a playable card" : null;
    }

    if (move.type === 'draw') {
        if (pending?.type === 'skips') {
            return 'Play an ace or skip';
        }
        if (!hasCardsToDraw(state)) {
            return 'No cards left to draw';
        }
        return null;
    }

    const { playedCardsIds } = move;

    if (!playedCardsIds.length) {
        return 'No cards played';
    }

    const playedCards: Card[] = [];
    for (const id of playedCardsIds) {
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

    if (!isPlayable({ card: firstCard, topCard, currentSuit, pending })) {
        if (pending?.type === 'draws') {
            return 'Play a 7 or draw';
        }
        if (pending?.type === 'skips') {
            return 'Play an ace or skip';
        }
        return `${firstCard.id} doesn't match the table`;
    }

    const isOber = firstCard.rank === 'ober';
    if (isOber && !move.chosenSuit) {
        return 'Choose a suit for the ober';
    }
    if (!isOber && move.chosenSuit) {
        return 'Only an ober can change the suit';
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

    const pendingDraws = pending?.type === 'draws' ? pending.count : 0;
    const cardsToDraw = Math.max(1, pendingDraws);

    // refill before each card, 7 can empty the draw pile midway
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
    const { currentPlayerIndex, hands, playersOrder, playPile, pending } = state;
    const { playedCardsIds } = move;

    const hand = hands[playersOrder[currentPlayerIndex]];

    for (const cardId of playedCardsIds) {
        const cardIndex = hand.findIndex((card) => card.id === cardId);
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found`);
        }
        const [cardToPlay] = hand.splice(cardIndex, 1);
        playPile.push(cardToPlay);
    }

    const topCard = playPile.at(-1)!;

    return {
        ...state,
        currentSuit: move.chosenSuit ?? topCard.suit,
        pending: getPending(topCard.rank, playedCardsIds.length, pending),
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}
