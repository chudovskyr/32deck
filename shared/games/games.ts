import type { GameDefinition } from './gameDefinition.ts';
import { mauMau } from './mauMau/game.ts';

// add new games here
const games = { mauMau };

export type GameType = keyof typeof games;

type Game = (typeof games)[GameType];
export type GameState = Parameters<Game['makeMove']>[0];
export type GameMove = Parameters<Game['makeMove']>[1];
export type GameView = ReturnType<Game['getPlayerView']>;
export type GameRules = Game['defaultRules'];

export const GAMES: Record<
    GameType,
    GameDefinition<GameState, GameMove, GameView, GameRules>
> = games;
export const DEFAULT_GAME_TYPE: GameType = 'mauMau';

export function isSameRules(a: GameRules, b: GameRules): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}
