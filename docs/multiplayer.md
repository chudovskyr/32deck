# Multiplayer

The server runs every game. Clients send requests, the server checks them, updates the game and sends each player only what they're allowed to see.

## How a move travels

1. The client sends a `move` event.
2. The server checks the data (Zod) and the rules (game engine).
3. Invalid: the server replies with an error, the client shows a toast.
4. Valid: the server sends every player a `stateUpdated` event with their own view: their hand, the other players' card counts, the top card.

Other players' cards never leave the server.

## Where the code is

| File                                          | What it does                                   |
| --------------------------------------------- | ---------------------------------------------- |
| `shared/`                                     | game rules and event types, used by both sides |
| `server/index.ts`                             | receives events, sends state                   |
| `server/rooms.ts`                             | rooms and players, no socket code              |
| `server/schemas.ts`                           | checks incoming data                           |
| `src/socket.ts`, `src/hooks/useOnlineGame.ts` | the only client code that talks to the server  |

## Inside the server

- `addSeat` and `removeSeat` (`rooms.ts`) are the only way into or out of a room, so the clean-up (new owner, ending the game, deleting the room) lives in one place.
- Every change ends with `emitState`: it sends each player their view and syncs the turn timer. A new game object means a new turn, so AFK moves and bots need no extra wiring.

## Events

All typed in `shared/socketEvents.ts`.

**Client → server:** `createRoom`, `joinRoom`, `addBot`, `removeBot`, `setRules`, `startGame`, `move`, `startNextRound`, `returnToRoom`, `leaveRoom`. Each gets a reply: ok, or an error message. The new state always comes separately, through `stateUpdated`.

**Server → client:**

| Event                | When                                                 |
| -------------------- | ---------------------------------------------------- |
| `stateUpdated`       | after every change: the room and game, as you see it |
| `session`            | on first connect: your secret token                  |
| `connectionReplaced` | you opened the game in another tab                   |

## Reconnecting

Your **seat** (your place in a room) belongs to a secret token in `localStorage`, not to the connection. After a refresh or a lost signal, the browser reconnects with the same token and gets its seat back.

- **During a game:** 60 s to come back, then you're removed.
- **In the lobby:** disconnecting removes you right away.
- **Two tabs:** the newest tab takes the seat.

## Leaving

- During a game: your cards go back into the draw pile and the game goes on.
- Fewer than 2 players left → the remaining player goes back to the lobby.
- The owner leaves → the next human player becomes the owner.
- The last human leaves → the room is deleted, bots included.

## Turn timer

- Each turn has 25 s, or 6 s when the player on turn is offline.
- Time runs out → the server plays for them: draw (or take the penalty / skip), otherwise the first playable card.

## Bots

- The owner adds and removes bots in the room, before the game starts. They take seats like players (5 at most).
- A bot moves after 2 s, through the same timer. It plays a card when it can (the draw or skip card first, the suit changer last), otherwise it skips or draws.
- A bot decides from the same view a human player gets, so it can't see other hands.
- Bots stay in the room after a game.

## Rules

- The room stores the rules for the next game, Slovak by default.
- Only the owner changes them, and only in the lobby (`setRules`). Every change sends the whole rules object.
- Zod checks the limits (1–6 starting cards, 1–30 cards to draw) and that the draw, skip and suit changer cards are all different.
- Presets (Slovak, Czech) are just filled-in rules. The client shows "custom" when the values match no preset.
- `startGame` copies the rules into the game. Every player's view includes them, so the hints ("play 7 or draw 3 cards") follow the rules.

## Hosting

- **Server:** Render, one instance. Node 24 runs the TypeScript directly, no build step.
- **Client:** static files on Cloudflare.
- Rooms live in memory. A restart clears them.

## Testing on other devices (dev)

- `npm run dev -- --host`, open `http://<LAN IP>:5173` on the phone.
- `.env.local`: `VITE_SERVER_URL=http://<LAN IP>:3001`.
- `CLIENT_ORIGIN=http://<LAN IP>:5173 npm run dev:server`.
