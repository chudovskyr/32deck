import { createDeck, shuffleCards, type Card, type Suit } from './deck.ts';

export type Pending = { type: 'draws' | 'skips'; count: number } | null;

export interface RoundState {
    playersOrder: string[]; // seat order, copied from the game when the round starts
    currentPlayerIndex: number;
    hands: Record<string, Card[]>; // per player id

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;

    pending: Pending;
}

export interface RoundView {
    myId: string;
    myHand: Card[];

    drawPileLength: number;
    playPileTop: Card[]; // last few played cards, top card last
    currentSuit: Suit;
    currentPlayerId: string;

    pending: Pending;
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

    for (const { id, cardsToDeal } of roundPlayers) {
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

    let pending: Pending = null;
    if (topCard.rank === '7') {
        pending = {
            type: 'draws',
            count: 3,
        };
    } else if (topCard.rank === 'ace') {
        pending = {
            type: 'skips',
            count: 1,
        };
    }

    return {
        playPile,
        drawPile: deck,
        currentSuit: topCard.suit,

        playersOrder,
        hands,
        currentPlayerIndex: playersOrder.indexOf(startingPlayerId),

        pending,
    };
}

// the round is over when only one player has cards left, that player lost
export function getRoundLoser(round: RoundState): string | null {
    const playersWithCards = round.playersOrder.filter((id) => round.hands[id].length > 0);
    return playersWithCards.length === 1 ? playersWithCards[0] : null;
}

export function getRoundView(state: RoundState, playerId: string): RoundView {
    const { playPile, drawPile, currentSuit, hands, currentPlayerIndex, playersOrder, pending } =
        state;

    return {
        myId: playerId,
        myHand: hands[playerId],
        drawPileLength: drawPile.length,
        playPileTop: playPile.slice(-3),
        currentSuit,
        currentPlayerId: playersOrder[currentPlayerIndex],
        pending,
        canDraw: !getMoveError(state, { playerId, type: 'draw' }),
        canSkip: !getMoveError(state, { playerId, type: 'skip' }),
    };
}

// can this card go on the table
export function isPlayable({
    card,
    topCard,
    currentSuit,
    pending,
}: {
    card: Card;
    topCard: Card;
    currentSuit: Suit;
    pending: Pending;
}): boolean {
    if (pending?.type === 'draws' && pending.count > 0) {
        return card.rank === '7';
    }
    if (pending?.type === 'skips' && pending.count > 0) {
        return card.rank === 'ace';
    }
    return card.rank === 'ober' || card.suit === currentSuit || card.rank === topCard.rank;
}

// there is something to draw, possibly after reshuffling the play pile
function canDraw({ drawPile, playPile }: RoundState): boolean {
    return drawPile.length > 0 || playPile.length > 1;
}

// validate move
export function getMoveError(state: RoundState, move: Move): string | null {
    const { playersOrder, currentPlayerIndex, hands, playPile, currentSuit, pending } = state;
    const currentPlayerId = playersOrder[currentPlayerIndex];
    const hand = hands[currentPlayerId];
    const topCard = playPile.at(-1)!;

    if (getRoundLoser(state)) {
        return 'Round is over';
    }

    if (move.playerId !== currentPlayerId) {
        return 'Not your turn';
    }

    if (move.type === 'skip') {
        if (pending?.type === 'skips' && pending.count > 0) {
            return null;
        }
        if (canDraw(state)) {
            return "Can't skip, you can still draw";
        }
        const hasPlayableCards = hand.some((card) =>
            isPlayable({ card, topCard, currentSuit, pending }),
        );
        return hasPlayableCards ? "Can't skip, you have a playable card" : null;
    }

    if (move.type === 'draw') {
        if (pending?.type === 'skips' && pending.count > 0) {
            return 'Play an ace or skip';
        }
        if (!canDraw(state)) {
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
        if (pending?.type === 'draws' && pending.count > 0) {
            return 'Play a 7 or draw';
        }
        if (pending?.type === 'skips' && pending.count > 0) {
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

export function applyMove(state: RoundState, move: Move): RoundState {
    if (getMoveError(state, move)) {
        return state;
    }

    const newState = structuredClone(state);

    switch (move.type) {
        case 'draw':
            return applyDraw(newState);
        case 'skip':
            return applySkip(newState);
        case 'play':
            return applyPlay(newState, move);
        default:
            assertNever(move);
    }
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
        if (!canDraw(state)) {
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

    let newPendingDraws = pending?.type === 'draws' ? pending.count : 0;
    let newPendingSkips = pending?.type === 'skips' ? pending.count : 0;

    for (const cardId of playedCardsIds) {
        const cardIndex = hand.findIndex((card) => card.id === cardId);
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found`);
        }
        const [cardToPlay] = hand.splice(cardIndex, 1);

        if (cardToPlay.rank === '7') {
            newPendingDraws += 3;
        }

        if (cardToPlay.rank === 'ace') {
            newPendingSkips += 1;
        }

        playPile.push(cardToPlay);
    }

    let newPending: Pending = null;
    if (newPendingDraws) {
        newPending = {
            type: 'draws',
            count: newPendingDraws,
        };
    } else if (newPendingSkips) {
        newPending = {
            type: 'skips',
            count: (pending?.count ?? 0) > 0 ? newPendingSkips - 1 : newPendingSkips,
        };
    }

    return {
        ...state,
        currentSuit: move.chosenSuit ?? playPile.at(-1)!.suit,
        pending: newPending,
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}
