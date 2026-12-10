# 32deck

![CI](https://github.com/chudovskyr/32deck/actions/workflows/ci.yml/badge.svg)

Mau-Mau card game playable online with friends. Uses Slovak (Faraón) or Czech (Prší) rules, but you can also set your own. Built so more 32-card games can be added later.

**[Play it here](https://32deck.pages.dev)**

![demo](docs/demo.gif)

The first load can take longer while the server wakes up.

## How to play

- create a room and send the invite link, or join an existing one
- set custom rules before the game starts
- on your turn, match the top card's suit or rank, or draw a card
- get rid of your cards, the last player holding cards loses the round
- to try it alone, create a room and play against bots

Full rules: [Slovak Mau-Mau](docs/slovak-maumau.md).

## Features

- Rooms with invite links
- Server-authoritative: players only receive their own hand
- Reconnects: get your seat back after losing the connection (60 s grace period)
- One seat per browser: opening the game in a second tab moves you there
- Turn timer: the server plays for slow or offline players
- Bots: the room owner can fill empty seats with bots that play on the server
- House rules: the room owner picks a preset (Slovak, Czech) or sets their own: starting cards, which card makes the next player draw and how many, the skip card, the suit changer

## Tech stack

|         |                                                      |
| ------- | ---------------------------------------------------- |
| Client  | React 19, TypeScript, Vite, CSS Modules              |
| Server  | Node 24, Socket.IO, Zod, pino                        |
| Shared  | Pure TypeScript game engine used by both sides       |
| Tests   | Vitest                                               |
| CI      | GitHub Actions: format, lint, typecheck, build, test |
| Hosting | Cloudflare (client), Render (server)                 |

## Architecture

```
shared/   game rules and socket event types, no React, no sockets
server/   rooms, socket handlers, validation
src/      React client
```

- **The server holds the only real game state.** It validates every move and sends each player a filtered view: their own hand, opponents' card counts, the draw pile size.
- **Players are identified by a token** stored in the browser, not by the socket id, so a reconnect restores the seat.
- **Pure engine.** `shared/` is plain functions on plain data, so the rules are covered by 90+ unit tests that run without a server or a browser.
- **Thin socket layer on the client.** The `useOnlineGame` hook owns the socket, components only get state and callbacks.
- **Structured logs.** Every log line carries its socket id, so you can follow one player's session.

More details: [multiplayer](docs/multiplayer.md) (how a move travels, reconnects, leaving, bots, rules) and [errors](docs/errors.md) (when to return an error and when to throw).

## Run locally

```sh
npm ci
npm run dev:server   # server on http://localhost:3001
npm run dev          # client on http://localhost:5173
```

No env file needed, the defaults point to localhost. Production variables are in [.env.example](.env.example).

Server logs: `info` by default, `LOG_LEVEL=debug` adds every socket event. `dev:server` uses `debug` and pretty-prints the output.

## Limitations

- Rooms live in memory on one server instance. A restart clears them.
- The phone layout is busy with 3+ players.
