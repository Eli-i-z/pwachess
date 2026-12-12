# iPad Chess

A chess app for the iPad (and any browser) that you add to the Home Screen.

- **Play the computer:** seven offline bots, from Pebble (just learned the moves) to Titan (full strength),
  with optional hints and take-backs.
- **Pass and play:** two players on one iPad. The board can turn to the player to move, sit face to face
  across a table, or stay fixed.
- **Play online:** the original two-iPad game. One iPad hosts, the other joins with the same 4-digit code,
  and moves travel directly between them over WebRTC.
- **Puzzles:** rated puzzles that adapt to you, a puzzle streak, a daily puzzle and puzzles by theme
  (mates, forks, free pieces, promotion, endgames and more).
- **Learn:** an opening trainer (43 openings), endgame practice against the computer, a board-vision
  drill, chess tips, and a review of your past games that shows mistakes and better moves.
- **Themes:** 10 app colour themes, 16 boards, 8 piece colour sets and 4 piece styles.
- **Motion:** screens slide in and out like an iPhone app (View Transitions API), lists and cards animate as
  you scroll (CSS scroll-driven animations), and captures and castling animate on the board. Settings →
  Screen animations turns the screen and scroll effects off, and the iPad's Reduce Motion setting turns all of it off.

Everything except online play works offline once the app has been opened once.

**Clocks:** Bullet (1 min, 2|1), Blitz (3|2, 5 min), Normal (10 min, 15|10), Unlimited.

## Put it online (GitHub Pages)

1. Push this folder to a GitHub repo.
2. In the repo: **Settings → Pages → Deploy from a branch → `main` / root**.
3. On each iPad, open the Pages URL in Safari, then **Share → Add to Home Screen**.

## Play online

1. iPad 1: **Play → Play online → Host a game** → pick a mode and colour → type a 4-digit code.
2. iPad 2: **Play → Play online → Join a game** → type the same code.

## Good to know

- Both iPads need internet to find each other: the code is looked up on the free public
  [PeerJS](https://peerjs.com) broker. Moves then go peer to peer. To use your own
  broker, edit `js/config.js`.
- Some school or guest Wi-Fi blocks device-to-device traffic. PeerJS may relay the
  connection, or it may fail; try another network or a phone hotspot.
- The hosting iPad referees the game and clocks, so keep the app open on it.
  If the connection drops, the clocks pause and the iPads reconnect.
- With only 10,000 codes on a shared broker, anyone who guesses an open code could
  take the second seat before your opponent does.

## How it works

- `js/engine/` is the app's own chess engine (alpha-beta search), run in a background worker so the
  board stays smooth while a bot thinks. The bots, hints and game review all use it.
- The puzzles in `js/puzzle-data.js` were made for this app from games the engine played against
  itself (`tools/gen-puzzles.mjs`, then `tools/build-puzzles.mjs`), so there is no outside licence.
- Settings, puzzle rating, stats and finished games are kept on the device only (`localStorage`).

## Develop

`npm start` serves the app on http://localhost:8000. `npm test` runs the rules, clock, engine,
opening, bot and puzzle tests.
Third-party libraries in `vendor/`: chess.js and PeerJS (licences alongside).
