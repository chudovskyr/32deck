import { z } from 'zod';
import { SUITS } from '../shared/deck.ts';
import type { Move } from '../shared/engine.ts';
import { MAX_NAME_LENGTH } from '../shared/game.ts';
import type { JoinRoomPayload } from '../shared/socketEvents.ts';

export const tokenSchema = z.uuid();

export const playerNameSchema = z.string().trim().min(1).max(MAX_NAME_LENGTH);

export const joinRoomSchema = z.toZod<JoinRoomPayload>()(
    z.object({
        roomCode: z.string().trim().toLowerCase().length(6),
        playerName: playerNameSchema,
    }),
);

export const moveSchema = z.toZod<Move>()(
    z.discriminatedUnion('type', [
        z.object({
            playerId: z.string(),
            type: z.literal('play'),
            // at most the 4 cards of one rank
            playedCardsIds: z.array(z.string()).min(1).max(4),
            chosenSuit: z.enum(SUITS).optional(),
        }),
        z.object({ playerId: z.string(), type: z.literal('draw') }),
        z.object({ playerId: z.string(), type: z.literal('skip') }),
    ]),
);
