# 32deck

![CI](https://github.com/chudovskyr/32deck/actions/workflows/ci.yml/badge.svg)

Mau-Mau card game playable online with friends. Uses Slovak (Faraón) or Czech (Prší) rules, but you can also set your own. Built so more 32-card games can be added later.

**[Play here](https://32deck.pages.dev)**

![demo](docs/demo.gif)

The first load can take longer while the server wakes up.

## How to play

- create a room or join an existing one (add bots to try it alone)
- choose a preset or set custom rules for the game
- on your turn, match the top card's suit or rank, or draw a card
- get rid of your cards, the last player holding cards loses the round

Full rules: [Slovak Mau-Mau](docs/slovak-maumau.md).

## Features

- rooms with invite links
- server-authoritative: players only receive their own hand
- reconnect after closing the browser or losing the connection (90-second grace period)
- one seat per browser: opening the game in another tab moves your seat there
- turn timer: the server plays for slow or offline players
- bots: fill empty seats with bots that play on the server
- house rules: pick a preset (Slovak, Czech) or set your own (starting cards, which card makes the next player draw and how many, the skip card, the suit changer)
- mobile layout

## Tech stack

|         |                                                      |
| ------- | ---------------------------------------------------- |
| Client  | React 19, TypeScript, Vite, CSS Modules              |
| Server  | Node 24, Socket.IO, Zod, pino                        |
| Shared  | Pure TypeScript game engine used by both sides       |
| Tests   | Vitest, React Testing Library                        |
| CI      | GitHub Actions: format, lint, typecheck, build, test |
| Hosting | Cloudflare (client), Render (server)                 |

## Architecture

```
shared/   game rules and socket event types, no React, no sockets
server/   rooms, socket handlers, validation
src/      React client
```

- **the server holds the only real game state**: it validates every move and sends each player a filtered view: their own hand, opponents' card counts, the draw pile size
- **players are identified by a token** stored in the browser, not by the socket id, so a reconnect restores the seat
- **pure engine**: `shared/` is plain functions on plain data, the rules are covered by 120+ unit tests that run without a server or a browser
- **ready for more games**: the server's room code only knows the `GameDefinition` interface, not the rules of a game ([how to add one](#adding-a-game))
- **thin socket layer on the client**: the `useOnlineGame` hook owns the socket, components only get state and callbacks
- **structured logs**: every log line carries its socket id, so you can follow one player's session

More details: [multiplayer](docs/multiplayer.md) (how a move travels, reconnects, leaving, bots, rules) and [errors](docs/errors.md) (when to return an error and when to throw).

## Adding a game

1. **Rules**: write the game in `shared/games/<name>/` and export a `GameDefinition`.
2. **Register**: add it to `games` in `shared/games.ts`.
3. **Server checks**: add its Zod schemas to `server/gameSchemas.ts`.
4. **Frontend**: add a game screen (`OnlineGame.tsx`) and an optional form for custom rules (`RoomScreen.tsx`).

After step 2, TypeScript shows an error everywhere the new game is still missing.

## Run locally

```sh
npm ci
npm run dev:server   # server on http://localhost:3001
npm run dev          # client on http://localhost:5173
```

No env file needed, the defaults point to localhost. Production variables are in [.env.example](.env.example).

Server logs: `info` by default, `LOG_LEVEL=debug` adds every socket event. `dev:server` uses `debug` and pretty-prints the output.

## Limitations

- rooms live in memory on one server instance, a restart clears them
