# GamerFinder

Find people to play with: search a game, see available players and open parties, request to join, and chat with your party.

## Requirements

- Docker Desktop (running)
- The env file `frontend/.env.local` (included in our submission). To make your own, copy `.env.example` to `frontend/.env.local` and fill in every value.

## 0. Install dependencies

```sh
npm install
```

## 1. Start the app

```sh
docker compose up --build
```

Wait for `Ready` (the first build takes a few minutes), then leave this terminal running. Elasticsearch needs another 20 to 40 seconds before search works.

## 2. Load the game catalog

In a second terminal, from the project folder:

```sh
docker compose exec app npm run games:import
```

This imports 20 games from IGDB. Without this step the Games page is empty.

## 3. Add test users

```sh
docker compose exec app node --env-file=frontend/.env.local backend/seedUsers.js
```

| Username    | Email                   |
| ----------- | ----------------------- |
| AlexPlays   | seed-alex@example.com   |
| BlakeFPS    | seed-blake@example.com  |
| CaseyCasual | seed-casey@example.com  |
| DrewRanked  | seed-drew@example.com   |
| EmeryGG     | seed-emery@example.com  |
| FinnSolo    | seed-finn@example.com   |

Password for all of them: `seedpassword`

## 4. Run one search

Open http://localhost:3000, log in (any seed user, or sign up), go to **Search**, and search for any game. The first search creates the search indexes that step 5 needs.

## 5. Add test parties

```sh
docker compose exec app node --env-file=frontend/.env.local backend/parties/seedParties.js
```

| Game         | Mode        | Host        | Spots       |
| ------------ | ----------- | ----------- | ----------- |
| Apex Legends | Trios       | AlexPlays   | 1 of 3 open |
| Fortnite     | Squads      | CaseyCasual | 3 of 4 open |
| Valorant     | Competitive | DrewRanked  | Full        |

Run each seed once on a fresh database.

## 6. Try it

- **Join a party:** log in as FinnSolo, search Fortnite, and request to join. Log in as CaseyCasual in another browser to accept, then chat.
- **Availability:** in one browser, mark yourself available for a game on Search. In another, search that game to see the player. Availability lasts 90 seconds and refreshes every 30 seconds while the page is open.
- **Admin:** reports appear at `/admin` for users whose `role` is `admin` in MongoDB.

## Stop and reset

```sh
docker compose down      # stop
docker compose down -v   # stop and delete all data
```

## Run without Docker for the app (optional)

Needs Node.js 22 or newer.

```sh
docker compose up -d mongo redis elasticsearch
npm install
npm run dev
```

Then run steps 2 to 5 from the project folder without the `docker compose exec app` prefix.

## Troubleshooting

- **Games page is empty:** run step 2.
- **Game search finds nothing after importing:** run `docker compose restart app`. Games are copied into search on the first search after the app starts.
- **Parties missing from search:** do step 4, then run step 5 again.
- **"port is already allocated":** MongoDB, Redis, or Elasticsearch is already running locally. Stop it and try again.
- **`docker: command not found`:** open Docker Desktop, then open a new terminal.

## Project structure

- `backend/`: API logic (auth, profiles, games, search, parties, chat, friends, reports).
- `frontend/`: Next.js pages; `frontend/app/api/` maps URLs to handlers in `backend/`.
- `compose.yaml`: the app, MongoDB (replica set), Redis, and Elasticsearch.
