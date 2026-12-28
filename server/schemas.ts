import { z } from 'zod';
import { MAX_NAME_LENGTH, ROOM_CODE_LENGTH } from '../shared/constants.ts';
import { GAMES, type GameType } from '../shared/games/games.ts';
import type {
    CreateRoomPayload,
    JoinRoomPayload,
    RemoveBotPayload,
    SetGameTypePayload,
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

export const setGameTypeSchema = z.toZod<SetGameTypePayload>()(
    z.object({ gameType: z.enum(Object.keys(GAMES) as GameType[]) }),
);
