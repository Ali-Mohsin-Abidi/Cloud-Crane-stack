# SkyStack

A browser-based crane tower-stacking arcade game built with HTML5 Canvas, CSS, and JavaScript. It runs as a static website and does not require a build step.

## Run locally

From this folder, run:

```bash
python -m http.server 8000
```

Open <http://localhost:8000>. Use a local HTTP server rather than opening `index.html` directly because the Firebase multiplayer module uses ES module imports.

## Controls

- Tap/click or press **Space** to drop a building block.
- Press **P** to pause.

## Firebase online 1v1 setup

The online module currently uses **Firebase Anonymous Authentication** and **Realtime Database**. Email/password or passwordless email-link sign-in is not required for the current multiplayer flow.

1. In Firebase Console, open **Authentication → Sign-in method** and enable **Anonymous**.
2. Create/enable **Realtime Database** in the same Firebase project and region configured in `js/online.js`.
3. Open **Realtime Database → Rules**.
4. Copy the contents of `database.rules.json` into the Rules editor and click **Publish**.
5. Host the game over HTTPS (or use `localhost` for local testing).
6. Open the game in two separate browsers/devices. Create a room on one and join using its five-character room code on the other.

The Firebase web API key in `js/online.js` identifies the web app; it is not a substitute for database security rules. Never put service-account credentials in client-side files.

### Multiplayer notes

- **Endless Battle** compares the players' final scores.
- **Time Attack** starts at 60 seconds and adds 2 seconds for each locally detected perfect placement.
- Realtime Database synchronizes room/player state and presence.
- Client-side score updates and perfect-drop rewards are suitable for a prototype, not cheat-proof competitive play. For a public ranked release, move score validation, time rewards, and winner settlement to trusted Cloud Functions or another authoritative server.
- Test real multiplayer with two authenticated clients; a successful local production build does not prove Firebase rules, project configuration, or network access are correct.

## Deploy

Serve the repository root as a static site. `index.html` is the entry point. Use HTTPS for production.

## Branding and saved progress

Logo, favicon, thumbnail, loading artwork, city backgrounds, and character sprites are in `assets/`. The existing local save key is preserved so browser-stored single-player progress remains available.
