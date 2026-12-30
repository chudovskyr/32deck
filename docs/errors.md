# Errors

How the app reports failures.

| Failure        | Example                                                | How it's reported              | Handled by                             |
| -------------- | ------------------------------------------------------ | ------------------------------ | -------------------------------------- |
| Player mistake | "Not your turn"                                        | returns `{ ok: false, error }` | client shows a toast                   |
| Bug            | a card that passed validation is missing from the hand | `throw new Error(...)`         | server logs it, replies "Server error" |

The test: **can a player cause it by sending a request?** Yes → return. No → throw.

## Result

```ts
// shared/result.ts
export type Result<Data extends object = object> =
    ({ ok: true } & Data) | { ok: false; error: string };
```

```ts
{ ok: true, game }                    // success, with data if there is any
{ ok: false, error: 'Not your turn' } // failure, with a message
```

It travels unchanged from the game engine through the server to the client.

## Server

- Every request runs inside `handleSafely`. A throw becomes "Server error", so one bug never crashes the server or ends other games.
- Incoming data is checked with Zod first (`server/schemas.ts`, `server/gameSchemas.ts`), so malformed data never reaches the game.
- Every check runs before anything changes. A failure halfway leaves the room as it was.

## Client

- No reply within 5 s → an error toast like any other: "server is not responding".
- Connection problems are shown in a banner, not as errors.
