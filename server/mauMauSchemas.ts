import { z } from 'zod';
import { RANKS, SUITS } from '../shared/deck.ts';
import type { Move } from '../shared/games/mauMau/engine.ts';
import { MAX_DRAW_COUNT, MAX_STARTING_CARDS } from '../shared/games/mauMau/rules.ts';
import type { SetRulesPayload } from '../shared/socketEvents.ts';
import { playerIdSchema } from './schemas.ts';

export const setRulesSchema = z.toZod<SetRulesPayload>()(
    z.object({
        rules: z
            .object({
                startingCards: z.int().min(1).max(MAX_STARTING_CARDS),
                drawRank: z.enum(RANKS),
                drawCount: z.int().min(1).max(MAX_DRAW_COUNT),
                skipRank: z.enum(RANKS),
                suitChangerRank: z.enum(RANKS),
            })
            // one rank can't have two effects
            .refine(
                ({ drawRank, skipRank, suitChangerRank }) =>
                    new Set([drawRank, skipRank, suitChangerRank]).size === 3,
            ),
    }),
);

export const moveSchema = z.toZod<Move>()(
    z.discriminatedUnion('type', [
        z.object({
            playerId: playerIdSchema,
            type: z.literal('play'),
            // at most the 4 cards of one rank
            playedCardIds: z.array(z.string()).min(1).max(4),
            chosenSuit: z.enum(SUITS).optional(),
        }),
        z.object({ playerId: playerIdSchema, type: z.literal('draw') }),
        z.object({ playerId: playerIdSchema, type: z.literal('skip') }),
    ]),
);
