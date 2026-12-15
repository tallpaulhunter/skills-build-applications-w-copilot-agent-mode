# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React components responsible for rendering and user interaction, and use the shared API client for relative `/api` requests through the Vite proxy.
- Logic tier decision: Keep request validation and HTTP responses in Express routes, with activity, team, leaderboard, and workout behavior implemented in the service layer.
- Data tier decision: Use Mongoose models for persisted records and references; seed the required users, teams, activities, and workouts without deleting unrelated records.
- Activity tracking approach: Validate that `userId` and `teamId` are well-formed IDs for existing records, reject invalid references with a 4xx response, and save the related user, team, activity type, minutes, computed points, and occurrence time.
- Team management approach: Require a team name, preserve the submitted name and mascot, and return created and listed teams with their members.
- Leaderboard approach: Sum activity points by team, sort totals from highest to lowest, and include each team's name, total points, and 1-based rank.
- Workout suggestions approach: Find the user by email, use their goal or recent activity to choose the first suggestion's focus, explain the recommendation, and return a 4xx response when no user matches.

## Test plan

Run the relevant checks after implementation; a failure points to a regression or unmet contract in that tier.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — a failure indicates a model, reference, or seed-data contract is unmet.
- API command: `npm run test:api --prefix octofit-tracker/backend` — a failure indicates an endpoint's validation, response, or service behavior does not match the API contract.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — a failure indicates a UI, routing, API-client, or empty/error-state contract is unmet.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — a failure indicates a backend TypeScript type or compile error.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — a failure indicates a frontend TypeScript or production-build error.
