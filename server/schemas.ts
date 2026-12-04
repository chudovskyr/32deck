import { z } from 'zod';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '../shared/constants.ts';
import { RANKS, SUITS } from '../shared/deck.ts';
import type { Move } from '../shared/engine.ts';
import { MAX_DRAW_COUNT, MAX_STARTING_CARDS } from '../shared/rules.ts';
import type {
    CreateRoomPayload,
    JoinRoomPayload,
    RemoveBotPayload,
    SetRulesPayload,
} from '../shared/socketEvents.ts';

export const tokenSchema = z.uuid();

export const playerIdSchema = z.uuid();

export const playerNameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);

export const createRoomSchema = z.toZod<CreateRoomPayload>()(
    z.object({ playerName: playerNameSchema }),
);

export const joinRoomSchema = z.toZod<JoinRoomPayload>()(
    z.object({
        roomCode: z.string().trim().toLowerCase().length(ROOM_CODE_LENGTH),
        playerName: playerNameSchema,
    }),
);

export const removeBotSchema = z.toZod<RemoveBotPayload>()(z.object({ botId: playerIdSchema }));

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
