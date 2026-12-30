import type { GameDefinition } from './games/gameDefinition.ts';
import { mauMau } from './games/mauMau/game.ts';

// add new games here
const games = { mauMau };

export type GameType = keyof typeof games;

type Game = (typeof games)[GameType];
// types derived from games, each type covers all games (e.g. GameMove is a move from any game)
export type GameState = Parameters<Game['makeMove']>[0]; // the whole game (server only)
export type GameMove = Parameters<Game['makeMove']>[1]; // what players send
export type GameView = ReturnType<Game['getPlayerView']>; // what one player can see
export type GameRules = Game['defaultRules']; // rules that can customized

export const GAMES: Record<
    GameType,
    GameDefinition<GameState, GameMove, GameView, GameRules>
> = games;
export const DEFAULT_GAME_TYPE: GameType = 'mauMau';

export function isSameRules(a: GameRules, b: GameRules): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
}
