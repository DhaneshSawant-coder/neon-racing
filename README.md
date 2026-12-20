# Neon Circuit: multiplayer on Render

1. Put these files in a GitHub repo, keeping `server.js`, `package.json` and `public/index.html` together.
2. On Render choose New, then Web Service, and connect the repo.
3. Build command: `npm install`. Start command: `npm start`. The free plan works.
4. Open your Render URL. Create a room, share the 4-letter code, and press Start race.

Notes
- Room data is held in memory only. It vanishes when a room empties or the service restarts or sleeps.
- The free plan sleeps after idle time, so the first load can take about a minute.
- Up to 5 drivers per room. Empty places are filled by AI drivers, which the host's browser simulates.
- If the host leaves, the room closes.
