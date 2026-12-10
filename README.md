# iPad Chess

A two-player chess PWA. One iPad hosts, the other joins with the same 4-digit code,
and moves travel directly between them over WebRTC.

**Modes:** Bullet (1 min, 2|1), Blitz (3|2, 5 min), Normal (10 min, 15|10), Unlimited.

## Put it online (GitHub Pages)

1. Push this folder to a GitHub repo.
2. In the repo: **Settings → Pages → Deploy from a branch → `main` / root**.
3. On each iPad, open the Pages URL in Safari, then **Share → Add to Home Screen**.

## Play

1. iPad 1: **Host a game** → pick a mode and colour → type a 4-digit code.
2. iPad 2: **Join a game** → type the same code.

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

## Develop

`npm start` serves the app on http://localhost:8000. `npm test` runs the rules and clock tests.
Third-party libraries in `vendor/`: chess.js and PeerJS (licences alongside).
