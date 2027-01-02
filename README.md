# myhealth-ui

[![Tests](https://github.com/josefo225/myhealth-ui/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/josefo225/myhealth-ui/actions/workflows/tests.yml)

The web app of **myhealth**, a personal app that compares the calories eaten with the calories burned, to
see each week if a diet needs a change. It is designed for the phone first and also works on the computer.

The data and every calculation live in the backend, [myhealth-be](https://github.com/josefo225/myhealth-be).
Users log in through [gatekeeper](https://github.com/josefo225/gatekeeper), the identity service shared by
the owner's apps.

**Status:** the project setup, the login, the connection with the backend, the layout, the profile, the weight, the
machine measurements, the skinfolds, the tape measures, the goal and the user's own foods are done. After the first
login, the app asks for the profile and then offers to add the first weight and to choose the goal. *Body* has the
weights, with a chart of the last 3 months or the last year, and what the user's machines (InBody, SmartBody or
another one) measured, the body fat that the skinfolds give, and the tape measures. *Foods* has the foods that the
user adds from their labels, with a search by name. *More* has the profile, the goal with its suggested calories, the
theme (dark or light), the language (English or Spanish), the account and the logout.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.
- [docs/myhealth-api.md](docs/myhealth-api.md): the backend's API contract (a copy of its `FRONTEND.md`).

## Stack

| What | Choice |
|---|---|
| Language and UI | React 19 + TypeScript (strict), built with Vite |
| Routing | React Router (data mode) |
| Login | `oidc-client-ts` (authorization code + PKCE), with the tokens only in memory |
| API | the browser's `fetch`, through one small module |
| Styling | plain CSS, with a dark and a light theme |
| Tests | Vitest + React Testing Library (unit), Playwright (browser checks) |
| Lint and format | oxlint, Prettier |

## Run locally

Needs Node 22.22 or later (the active LTS is recommended) and Docker, for gatekeeper and the backend.

1. Start gatekeeper and then the backend: `docker compose up -d --build` in each repository. They answer on
   `http://localhost:8081` and `http://localhost:8083`.
2. Once: register the app (see *Deploy*, with the local addresses). Then sign up on gatekeeper's page, and
   an admin grants the user access to `myhealth` with the role `USER`.
3. Install and start the app:

   ```sh
   npm ci
   npm run dev
   ```

It runs on **exactly `http://localhost:5175`**: the login only accepts that address, so the dev server
fails instead of moving to another port when 5175 is busy.

## Settings

Vite environment variables, read by `src/config.ts`. The app stops with a clear error in the browser's
console if one is missing. They end up in the browser: never put a secret in them.

| Variable | Local value (`.env.development`) | What |
|---|---|---|
| `VITE_GATEKEEPER_URL` | `http://localhost:8081` | gatekeeper's issuer URL |
| `VITE_CLIENT_ID` | `myhealth-web` | this app's client id in gatekeeper |
| `VITE_API_URL` | `http://localhost:8083` | the myhealth backend (the API is under `/api/v1`) |

The unit tests use the fake values in `.env.test`.

## Checks

```sh
npm run lint          # oxlint
npm run format:check  # Prettier (npm run format to fix)
npm run test          # Vitest
npm run build         # type check and production build into dist/
```

## Browser checks

`npm run e2e` runs the Playwright checks in `e2e/` in Playwright's own Chromium, against the local gatekeeper and
backend: login, reload without the password, logout, a login that fails, the home page with the backend's answer and
without the backend, the navigation, both themes and both languages at phone and computer width, and the profile, the
weights, the machines, the skinfolds, the tape measures, the goals and the foods with invented answers. They don't
change any data. The command starts the dev server if it isn't running. GitHub doesn't run them. They need a local
account with the role `USER` in myhealth, given only in the environment (never in a file):

```powershell
$env:E2E_USER_EMAIL = 'you@example.com'; $env:E2E_USER_PASSWORD = '…'; npm run e2e
```

Once per machine: `npx playwright install chromium`.

`e2e/profileWrites.spec.ts` is the only file that **changes data in the backend**, so it is skipped by default.
Run it only when the backend on 8083 uses a temporary, empty database:

```powershell
$env:E2E_TEMPORARY_DATABASE = 'yes'; npm run e2e -- profileWrites
```

## Deploy

The app is static files (`npm run build` creates them in `dist/`). The complete guide arrives with the
*README and deployment guide* feature. What a deployment needs so far, where `<app-host>` is the address of
the app:

1. **Settings:** the three variables of *Settings*, with the environment's own values, set when running
   `npm run build`. The build doesn't fail if one is missing: the app stops when it opens.
2. **Registration in gatekeeper**, as data in its admin UI, for each environment. In the application
   `myhealth`, the client `myhealth-web`:
   - redirect URI `https://<app-host>/callback` (local: `http://localhost:5175/callback`)
   - post-logout redirect URI `https://<app-host>/` (local: `http://localhost:5175/`)
   - scopes `openid`, `profile`, `email`
3. **Access:** each user needs access to `myhealth` with the role `USER`.
4. **CORS:** `https://<app-host>` (without a path or a final slash) in the allowed origins of both services:
   - gatekeeper: `GATEKEEPER_CORS_ALLOWEDORIGINS`
   - the myhealth backend: `CORS_ALLOWED_ORIGINS`

   `http://localhost:5175` is already in the local settings of both.
5. **Web server:** every path that is not a file, such as `/callback`, must answer `index.html`. `/firstPaint.js` keeps
   its name in every version, so browsers must check for a new one, as with `index.html`: only `/assets/*` can
   be cached for a year.
