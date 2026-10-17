import { createDeck, shuffleCards, type Card, type Suit } from './deck';

interface PlayerData {
    hand: Card[];
    name: string;
    id: string;
}

interface GameState {
    playersOrder: string[];
    currentPlayerIndex: number;
    players: Record<string, PlayerData>;

    drawPile: Card[];
    playPile: Card[];
    currentSuit: Suit;
}

interface PlayerInputData {
    name: string;
    cardsToDeal: number;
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
