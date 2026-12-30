# myhealth-ui

[![Tests](https://github.com/josefo225/myhealth-ui/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/josefo225/myhealth-ui/actions/workflows/tests.yml)

The web app of **myhealth**, a personal app that compares the calories eaten with the calories burned, to
see each week if a diet needs a change. It is designed for the phone first and also works on the computer.

The data and every calculation live in the backend, [myhealth-be](https://github.com/josefo225/myhealth-be).
Users log in through [gatekeeper](https://github.com/josefo225/gatekeeper), the identity service shared by
the owner's apps.

**Status:** only the project setup is done. The app shows its name and nothing else yet.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.

## Stack

| What | Choice |
|---|---|
| Language and UI | React 19 + TypeScript (strict), built with Vite |
| Styling | plain CSS |
| Tests | Vitest + React Testing Library |
| Lint and format | oxlint, Prettier |

## Run locally

Needs Node 22.22 or later (the active LTS is recommended).

```sh
npm ci
npm run dev
```

It runs on **exactly `http://localhost:5175`**: the login will only accept that address, so the dev server
fails instead of moving to another port when 5175 is busy.

## Checks

```sh
npm run lint          # oxlint
npm run format:check  # Prettier (npm run format to fix)
npm run test          # Vitest
npm run build         # type check and production build into dist/
```

## Deploy

The app is static files (`npm run build` creates them in `dist/`). The steps and settings arrive with the
*README and deployment guide* feature.
