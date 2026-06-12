# Heartwood

A cozy, real-time word search game for two people. Both players race through the
same themed puzzle, with live scores and length-weighted points.

## Run locally

```powershell
npm start
```

Then open `http://localhost:8080`.

## Play together

1. One player creates a room and chooses a world and round length.
2. Copy the invite link by clicking the six-letter room code.
3. The other player opens the link, enters their name, and joins.
4. The host starts the round when both players are ready.

Heartwood uses a locally bundled PeerJS client and WebRTC for direct
browser-to-browser multiplayer. There are no accounts, API keys, or hosted
databases to configure. Both players need an internet connection, and the game
must be served over HTTPS when deployed (local development on `localhost` is also
supported).

## Deploy

The app is entirely static: deploy `index.html`, `styles.css`, `app.js`, and the
`vendor` directory to any HTTPS static host such as GitHub Pages, Cloudflare
Pages, Netlify, or Vercel.
