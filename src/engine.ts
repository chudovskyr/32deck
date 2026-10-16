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
}

export function createInitialState(playersInput: PlayerInputData[]): GameState {
    const playersOrder: string[] = [];
    const players: Record<string, PlayerData> = {};

    for (const playerInput of playersInput) {
        const id = crypto.randomUUID();
        playersOrder.push(id);
        players[id] = {
            hand: [],
            name: playerInput.name,
            id,
        };
    }

    const deck = shuffleCards(createDeck());

    return {
        playPile: [],
        drawPile: deck,
        currentSuit: deck.at(-1)!.suit,

        playersOrder,
        players,
        currentPlayerIndex: 0,
    };
}
