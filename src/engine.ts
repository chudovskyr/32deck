import { type Card, type Suit } from './deck';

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
