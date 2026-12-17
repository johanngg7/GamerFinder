# GamerFinder

## Project structure

- `backend/` holds authentication, the database connection, and party API logic.
- `frontend/` holds the Next.js pages. Files under `frontend/app/api/` connect URLs to their handlers in `backend/`.

Run npm commands from the repository root. One Next.js server serves the pages and API routes.

## Local setup

Use Node.js 22 or newer and a MongoDB replica set. The first party endpoint also needs a Firebase project ID.

```sh
npm install
cp .env.example frontend/.env.local
```

Set `FIREBASE_PROJECT_ID` and adjust `MONGODB_URI` in `frontend/.env.local`, then run `npm run dev`. Open `http://localhost:3000`.

## Try party creation

For local testing, add this sample game to the database named in `MONGODB_URI`. The catalog integration will supply the game IDs, mode IDs, size limits, and supported platforms.

```js
db.games.updateOne(
  { _id: "sample-game" },
  { $set: { modes: [{ id: "co-op", maxSize: 4, platforms: ["pc"] }] } },
  { upsert: true },
);
```

Send a Firebase ID token from a signed-in user in the same Firebase project.

```sh
curl -i http://localhost:3000/api/parties \
  -H "Authorization: Bearer $FIREBASE_ID_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"gameId":"sample-game","modeId":"co-op","platform":"pc","size":4,"description":"One co-op session","preferences":{"playStyle":"casual"}}'
```

The API returns `201` with the party and its ID. The host takes the first spot, so a party of four starts with three open spots. A second creation attempt by the same host returns `409`.

## Game catalog

Set `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` in `frontend/.env.local` from https://dev.twitch.tv/console/apps. Then import the games from `backend/games/seedGames.js` into MongoDB. Redis must be running.

```sh
npm run games:import
```

Check the seed data against the test cases in `backend/games/testCases.js`. This needs no database.

```sh
npm run games:check
```

Start Docker first (`docker compose up`), then run users first, then parties:

```sh
npm run seed:users
npm run seed:parties
```

The password for the seeded users is `seedpassword`.

If that gives a connection error, run the same commands inside Docker:

```sh
docker compose exec app npm run seed:users
docker compose exec app npm run seed:parties
```

You can run them as many times as you like. Each run deletes the old test data and adds it again, so nothing gets duplicated. Real accounts are never touched.

### What you get

**6 users:** AlexPlays, BlakeFPS, CaseyCasual, DrewRanked, EmeryGG, FinnSolo

**3 parties:**

| Game         | Mode        | Host        | Spots       |
| ------------ | ----------- | ----------- | ----------- |
| Apex Legends | Trios       | AlexPlays   | 1 of 3 open |
| Fortnite     | Squads      | CaseyCasual | 3 of 4 open |
| Valorant     | Competitive | DrewRanked  | Full        |

FinnSolo is not in any party, so you can use them to test joining.

The party script also adds any missing games from `backend/games/seedGames.js`, so you don't need IGDB keys to use it.

## Search and availability

Search needs Redis and Elasticsearch, so set `REDIS_URL` and `ELASTICSEARCH_URL` in `frontend/.env.local`. With Docker, start them with `docker compose up -d redis elasticsearch`. Elasticsearch takes 20 to 40 seconds to start, and searches fail until it is ready.

- **Games:** the first game search after the server starts copies every game from MongoDB into Elasticsearch. After running `npm run games:import`, restart the server to pick up the changes.
- **Parties:** a party appears in search once `syncParty(partyId)` from `backend/search/parties.js` runs after it is created or changed. To copy every existing party at once, call `syncAllParties()`.
- **Profiles:** the first player search that filters by region, language, or experience copies every finished profile into Elasticsearch. After that, a profile is updated whenever its owner marks themselves available, or when `syncProfile(uid)` from `backend/search/profiles.js` runs.
- **Availability:** marking yourself available on `/search` lasts 90 seconds and refreshes every 30 seconds while the page stays open. Close the page and you drop out of results within 90 seconds.

To test, open `/search` in two browsers signed in as different users, mark one as available for a game, and search for that game from the other.

## Run with Docker

### First time

1. Install Docker Desktop and open it.

### Start

```sh
docker compose up --build
```

Open http://localhost:3000 once you see `Ready`. The first start takes a few minutes.

### Stop

Press `Ctrl + C`, then run:

```sh
docker compose down
```

### If something goes wrong

- **`docker: command not found`**: open Docker Desktop, then open a new terminal.
- **"port is already allocated"**: MongoDB or Redis is already running on your computer. Stop it (for example `brew services stop redis`) and try again.
