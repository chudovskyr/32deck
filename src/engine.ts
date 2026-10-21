import { createDeck, shuffleCards, type Card, type Suit } from './deck.ts';

export interface RoundState {
    playersOrder: string[]; // seat order, copied from the game when the round starts
    currentPlayerIndex: number;
    hands: Record<string, Card[]>; // per player id

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;

    // todo
    // pendingDraws: number;
    // pendingSkips: number;
}

export interface RoundView {
    myId: string;
    myHand: Card[];

    drawPileLength: number;
    playPileTop: Card[]; // last few played cards, top card last
    currentSuit: Suit;
    currentPlayerId: string;
}

export type Move = { playerId: string } & (
    { type: 'draw' } | { type: 'play'; playedCardsIds: string[]; chosenSuit?: Suit }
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

    return {
        playPile,
        drawPile: deck,
        currentSuit: playPile[0].suit,

        playersOrder,
        hands,
        currentPlayerIndex: playersOrder.indexOf(startingPlayerId),
    };
}

// the round is over when only one player has cards left, that player lost
export function getRoundLoser(round: RoundState): string | null {
    const playersWithCards = round.playersOrder.filter((id) => round.hands[id].length > 0);
    return playersWithCards.length === 1 ? playersWithCards[0] : null;
}

export function getRoundView(state: RoundState, playerId: string): RoundView {
    const { playPile, drawPile, currentSuit, hands, currentPlayerIndex, playersOrder } = state;

    return {
        myId: playerId,
        myHand: hands[playerId],
        drawPileLength: drawPile.length,
        playPileTop: playPile.slice(-3),
        currentSuit,
        currentPlayerId: playersOrder[currentPlayerIndex],
    };
}

// can this card go on the table
export function isPlayable(card: Card, topCard: Card, currentSuit: Suit): boolean {
    return card.rank === 'ober' || card.suit === currentSuit || card.rank === topCard.rank;
}

// validate move
export function getMoveError(state: RoundState, move: Move): string | null {
    const { playersOrder, currentPlayerIndex, hands, playPile, currentSuit, drawPile } = state;
    const currentPlayerId = playersOrder[currentPlayerIndex];

    if (getRoundLoser(state)) {
        return 'Round is over';
    }

    if (move.playerId !== currentPlayerId) {
        return 'Not your turn';
    }

    if (move.type === 'draw') {
        if (!drawPile.length) {
            return 'No cards in the draw pile';
        }
        return null;
    }

    const { playedCardsIds } = move;

    if (!playedCardsIds.length) {
        return 'No cards played';
    }

    const hand = hands[currentPlayerId];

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

    const topCard = playPile.at(-1)!;
    if (!isPlayable(firstCard, topCard, currentSuit)) {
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
    const { drawPile, currentPlayerIndex, hands, playersOrder, playPile } = state;

    const hand = hands[playersOrder[currentPlayerIndex]];

    const drawnCard = drawPile.pop();
    if (drawnCard) {
        hand.push(drawnCard);
    }

    if (!drawPile.length) {
        const newDrawPile = playPile.splice(0, playPile.length - 1);
        drawPile.push(...shuffleCards(newDrawPile));
    }

    return {
        ...state,
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

// mutates state, only call on the clone from applyMove
function applyPlay(state: RoundState, move: Extract<Move, { type: 'play' }>): RoundState {
    const { currentPlayerIndex, hands, playersOrder, playPile } = state;
    const { playedCardsIds } = move;

    const hand = hands[playersOrder[currentPlayerIndex]];

    for (const cardId of playedCardsIds) {
        // todo special cards
        const cardIndex = hand.findIndex((card) => card.id === cardId);
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found`);
        }
        const [cardToPlay] = hand.splice(cardIndex, 1);
        playPile.push(cardToPlay);
    }

    return {
        ...state,
        currentSuit: move.chosenSuit ?? playPile.at(-1)!.suit,
        currentPlayerIndex: getNextPlayerIndex(state),
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}
