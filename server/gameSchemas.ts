import type { z } from 'zod';
import type { GameMove, GameType } from '../shared/games/games.ts';
import type { SetRulesPayload } from '../shared/socketEvents.ts';
import * as mauMauGameSchemas from './mauMauSchemas.ts';

interface GameSchemas {
    moveSchema: z.ZodType<GameMove>;
    setRulesSchema: z.ZodType<SetRulesPayload>;
}

export const GAME_SCHEMAS: Record<GameType, GameSchemas> = { mauMau: mauMauGameSchemas };
