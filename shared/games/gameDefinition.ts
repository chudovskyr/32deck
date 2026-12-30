import type { Result } from '../result.ts';

export type Phase = 'playing' | 'roundOver' | 'gameOver';

export interface GameDefinition<State, Move, View, Rules> {
    name: string;
    minPlayers: number;
    maxPlayers: number;
    defaultRules: Rules;

    createGame(players: { id: string; name: string }[], rules: Rules): Result<{ game: State }>;
    startNextRound(game: State): Result<{ game: State }>;
    removePlayer(game: State, playerId: string): State;

    makeMove(game: State, move: Move): Result<{ game: State }>;
    applyBotMove(game: State, botId: string): Result<{ game: State }>;
    applyTimeoutMove(game: State, playerId: string): Result<{ game: State }>;

    getPhase(game: State): Phase;
    getCurrentPlayerId(game: State): string;
    getPlayerView(game: State, playerId: string): View;
}
