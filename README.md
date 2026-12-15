# iPad Chess

A chess app for the iPad (and any browser) that you add to the Home Screen.

- **Play the computer:** fifteen offline bots. A strength ladder from Pebble (just learned the moves) to
  Titan (full strength), plus eight playstyle bots: Echo copies you, Quinn hunts with the queen, Zara storms
  with pawns, Gambit Gus sacrifices for attack, Nell loves knights, Lena fianchettoes, Duke castles and
  defends, and Hugo trades into endgames. Optional clock, take-backs and teaching hints (the first tap
  gives the idea, the second shows the piece, the third shows the move and why).
- **Pass and play:** two players on one iPad. The board can turn to the player to move, sit face to face
  across a table, or stay fixed.
- **Play online:** the original two-iPad game. One iPad hosts, the other joins with the same 4-digit code,
  and moves travel directly between them over WebRTC.
- **Puzzles:** rated puzzles that adapt to you, a puzzle streak, a daily puzzle and puzzles by theme
  (mates, forks, free pieces, promotion, endgames and more).
- **Learn:** a lessons path in three tiers (Beginner, 22 lessons; Intermediate, 12; Advanced, 12), each its
  own path where every lesson unlocks the next. It runs from how the pieces move up to overloading,
  the Greek gift, the Lucena and Philidor positions and outposts, with board puzzles and quick quizzes
  that explain every answer. An opening trainer (43 openings), endgame practice against the computer, a
  board-vision drill, chess tips, and a board editor to set up any position and play or analyse it.
- **Game review:** book, best, excellent, good, inaccuracy, mistake and blunder labels with a reason for
  each mistake, an eval graph, the engine's best line, "find a better move" retries, play on from any
  move, a deeper check and PGN export. Rematches are saved to My games too.
- **Eval bar:** a toggleable bar in bot and pass and play games (gauge button or Settings), and in review.
  Online it only appears once the game is over.
- **Premoves:** queue your next move while the bot or your online opponent thinks; tap the board to cancel.
- **PGN:** import games by pasting or opening a .pgn file, export one game from review or all of them.
- **Themes:** 10 app colour themes, 22 boards, 8 board styles (wood, marble, glass, 3D tiles, book
  diagram, neon, felt), 6 piece sets (classic, geometric, pixel, letters, tokens, chunky), 8 piece colour
  sets, 5 piece finishes and 6 sound packs with a volume slider.
- **Motion:** screens slide in and out like an iPhone app (View Transitions API), lists and cards animate as
  you scroll (CSS scroll-driven animations), and captures and castling animate on the board. Settings →
  Screen animations turns the screen and scroll effects off, and the iPad's Reduce Motion setting turns all of it off.

Everything except online play works offline once the app has been opened once.

**Clocks:** Bullet, Blitz, Rapid, Classical and Delay presets, Unlimited, or a custom clock with any
minutes, increment and delay (the first seconds of each turn are free). Works for online, pass and play
and bot games.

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
opening, bot, puzzle, PGN, premove, editor and lesson tests.
Third-party libraries in `vendor/`: chess.js and PeerJS (licences alongside).
