import { createDeck, shuffleCards, type Card, type Suit } from './deck.ts';

interface PlayerData {
    hand: Card[];
    name: string;
    id: string;
}

export interface GameState {
    playersOrder: string[];
    currentPlayerIndex: number;
    players: Record<string, PlayerData>;

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;
}

export interface PlayerInputData {
    name: string;
    cardsToDeal: number;
}

export interface PlayerView {
    myId: string;
    myName: string;
    myHand: Card[];

    drawPileLength: number;
    playPileTop: Card[]; // last few played cards, top card last
    currentSuit: Suit;
    currentPlayerId: string;

    opponents: {
        id: string;
        name: string;
        cardCount: number;
    }[];
}

export function createInitialState(playersInput: PlayerInputData[]): GameState {
    const deck = shuffleCards(createDeck());

    const playersOrder: string[] = [];
    const players: Record<string, PlayerData> = {};

    for (const playerInput of playersInput) {
        const id = crypto.randomUUID();
        playersOrder.push(id);

        if (playerInput.cardsToDeal > deck.length) {
            throw new Error('Not enough cards in the deck');
        }
        const hand = deck.splice(0, playerInput.cardsToDeal);

        players[id] = {
            id,
            hand,
            name: playerInput.name,
        };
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
        players,
        currentPlayerIndex: 0,
    };
}

export type Move = { playerId: string } & (
    { type: 'draw' } | { type: 'play'; playedCardsIds: string[]; chosenSuit?: Suit }
);

function applyDraw(state: GameState): GameState {
    const { drawPile, currentPlayerIndex, players, playersOrder } = state;

    const playerData = players[playersOrder[currentPlayerIndex]];

    const drawnCard = drawPile.pop();
    if (drawnCard) {
        playerData.hand.push(drawnCard);
    }

    return {
        ...state,
        currentPlayerIndex: (currentPlayerIndex + 1) % playersOrder.length,
    };
}

export function getPlayerView(state: GameState, playerId: string): PlayerView {
    const { playPile, drawPile, currentSuit, players, currentPlayerIndex, playersOrder } = state;
    const { id, name, hand } = players[playerId];

    // seat order starting with the player after me
    const myIndex = playersOrder.indexOf(playerId);
    const opponents = [...playersOrder.slice(myIndex + 1), ...playersOrder.slice(0, myIndex)].map(
        (opponentId) => {
            const opponent = players[opponentId];
            return { id: opponent.id, name: opponent.name, cardCount: opponent.hand.length };
        },
    );

    return {
        myId: id,
        myName: name,
        myHand: hand,
        drawPileLength: drawPile.length,
        playPileTop: playPile.slice(-3),
        currentSuit,
        opponents,
        currentPlayerId: playersOrder[currentPlayerIndex],
    };
}

function applyPlay(state: GameState, move: Extract<Move, { type: 'play' }>): GameState {
    const { currentPlayerIndex, players, playersOrder, playPile } = state;
    const { playedCardsIds } = move;

    // validate: cards have the same rank, cards are on the hand, there is at least one card, cards are playable

    const playerData = players[playersOrder[currentPlayerIndex]];

    for (const cardId of playedCardsIds) {
        // todo special cards
        const cardIndex = playerData.hand.findIndex((card) => card.id === cardId);
        if (cardIndex === -1) {
            throw new Error(`Card ${cardId} not found`);
        }
        const [cardToPlay] = playerData.hand.splice(cardIndex, 1);
        playPile.push(cardToPlay);
    }

    return {
        ...state,
        currentSuit: move.chosenSuit ?? playPile.at(-1)!.suit,
        currentPlayerIndex: (currentPlayerIndex + 1) % playersOrder.length,
    };
}

function assertNever(x: never): never {
    throw new Error(`Unhandled case: ${JSON.stringify(x)}`);
}

// validate move
export function getMoveError(state: GameState, move: Move): string | null {
    const { playersOrder, currentPlayerIndex } = state;

    if (move.playerId !== playersOrder[currentPlayerIndex]) {
        return 'Not your turn';
    }

    return null;
}

export function applyMove(state: GameState, move: Move): GameState {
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
