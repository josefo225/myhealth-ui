# myhealth-ui

Web app of **myhealth**, the owner's personal health app (backend: `../myhealth-be`). It compares the
calories eaten with the calories burned, to see each week if the diet needs a change.

It is a **client of the `myhealth` application in gatekeeper**: it logs in through gatekeeper's
login page (authorization code + PKCE) and calls the backend's API (`/api/v1/**`) with the access
token. It never shows a login form and never handles a password.

The standards shared by all the owner's web apps are in `../../claude/projects/frontend.md`. When this file says
something different, this file wins. **Only the project setup, the login, the API module, the layout with the pages
*Today* (still almost empty) and *More*, the profile, the weight, the machine measurements, the skinfolds, the tape
measures, the goal and the user's own foods exist today:** the section about deployment says how it will be built.
When one needs a piece **mybudget-ui** (`../../mybudget/mybudget-ui`) already has, copy it with its tests and adapt
it, only in the feature that needs it. `../../claude/projects/new-project.md` lists the pieces and what to clean.

## Contracts (read before a feature)

- **The backend's:** `../myhealth-be/FRONTEND.md`. This repository keeps an exact copy in
  `docs/myhealth-api.md`, refreshed from the backend's `main` in the same change that uses it:
  `git -C ../myhealth-be show main:FRONTEND.md` (never from its working tree, which can be on another
  branch). A unit test fails until every code of the new copy has its text in `src/i18n/en.ts` and `es.ts`.
- **The login's:** `../../gatekeeper/gatekeeper-be/INTEGRATION.md`.
- This repository never changes the backend or gatekeeper. If the UI needs something the API
  doesn't offer (an endpoint, a field, a setting, a calculated value), stop and tell the owner:
  it becomes a backend feature first.

## Main principles (always apply)

1. **Keep it simple.** Before proposing any solution, check it against this principle first.
   Pick the simplest option that works: no extra layers, no state library, no component
   library or abstraction "for later". If a more complex option seems necessary, explain why
   the simple one is not enough.
2. **Security first, but standard.** Use a certified OIDC library (`oidc-client-ts`) for the
   login; never write the OAuth flow, token handling or crypto by hand. When simplicity and
   security conflict, explain the trade-off and let the owner decide.
3. **The frontend doesn't calculate.** It only displays and sends data; every calculation (calories,
   balances, averages, the suggested target) is the backend's. If a screen needs a computed value, the
   backend provides it. Any exception needs the owner's approval. There are none today.
4. **Phone first.** Pages are designed for a phone and then adapted to the computer. The daily record is
   used away from the computer, so it must be quick with one hand.
5. **Work by features.** All work is organized as features listed in [FEATURES.md](FEATURES.md).
   - Work on **one feature at a time**.
   - If a new feature is discovered during a session, add it to `FEATURES.md` (Phase 2,
     unless the Phase 1 goal can't be met without it) and to the session's todo list. Do not
     start it until the current one is finished.
   - When a feature is finished, mark it `[x]` in `FEATURES.md` before the user commits.

## Working rules

- **Questions.** A question without an answer is never a yes. Claude repeats the ones the user didn't
  answer, and waits for an explicit answer to each one.
- **Skills.** Every feature starts with Grill Me (the `grilling` skill): it asks about everything still
  undecided before the plan. Before suggesting the commit message, Claude reminds the user to run
  `/ponytail-review`, and waits for the answer.
- **The user's lists.** Changes in `FEATURES.md` that Claude didn't make are the user's, on purpose.
  Claude mentions them in one line and continues.
- **Temporary files** (scripts, test data, notes) never go inside the repository.
- **This repository is public.** Never leave a password, a key or personal data in any file, and never
  real health data: tests and examples use invented data.
- **Exceptions to the rules.** When Claude considers it necessary, it can propose an exception to
  any rule in this file, but it always asks the user first, explains why, and waits for the
  answer. No rule can be skipped with only a warning.
- **Only this repository.** Never work in another repository or project than the one the session
  has open: no file changes, no branches, no git. Reading the others and running them locally is
  fine. The only place outside to write in is the workspace guide (next rule).
- **Important decisions are stored in the workspace guide.** When a decision matters for the
  future, add one line to `../../claude/projects/decisions.md` (date, project, decision, why), and keep
  the detail here.
- **Approval before any file change.** Before creating or modifying any file, describe what
  will be done. For several changes, give a numbered task list. Implement only after the user
  approves it. Unrelated or additional changes found along the way need a new approval.
- **Libraries and tools go in the plan.** While planning a feature, look for libraries, packages
  or tools that can help, and propose the useful ones in the plan (what for, and why it is better
  than doing without it). Never propose or add one during the execution: if one turns out to be
  needed, stop and go back to the plan with the user.
- **One branch per feature.** Never work on `main`. Before starting a new feature, check
  whether `main` has changes to pull from `origin`; if it does, ask the user before pulling.
  Then suggest a branch name (`feature/NNN-short-name`, numbered in sequence) and ask the
  user to confirm it. Once confirmed, create the branch from `main` and do all the feature's
  work there.
- **Git responsibilities.** Never commit: commits are the user's responsibility. Pushing and
  creating pull requests are Claude's, only when the user asks:
  - Push only what the user has committed; if there are uncommitted changes, warn before pushing.
  - Never force-push and never push to `main`; only feature branches.
  - Create PRs against `main` with a summary and test plan. Never merge them.
  - When the work of the plan is complete, suggest a short commit message.
  - Repository: `https://github.com/josefo225/myhealth-ui`.
- **Backend work happens in a session opened in the backend's repository** (`../myhealth-be`, or
  gatekeeper's), following **its** CLAUDE.md, never from here. When the UI needs a backend
  change, describe it for the owner (the endpoint, fields, rules and errors), so they can take it
  to that session.
- **Registrations are data, not configuration.** The `myhealth-web` client and the users'
  access are created through gatekeeper's admin UI (gatekeeper-ui), never by editing
  gatekeeper's config or SQL.
- **Deployment notes.** When a feature adds something a deployment needs (an environment
  variable, a redirect URI to register, an origin to allow in gatekeeper's or the backend's
  CORS), add it to the *Deploy* section of [README.md](README.md) in the same change.
- **Versions: LTS or the latest stable.** Tools with an LTS line (Node) use the **active
  LTS**. Libraries without LTS (React, Vite, TypeScript, React Router, …) use the **latest
  stable release** (npm's `latest` tag). Never pre-releases (`alpha`, `beta`, `rc`, `canary`,
  `next`, `experimental`), never deprecated or unmaintained packages. Before adding a package,
  check its version, that it is maintained and that its `engines` accept our Node version.
  `package-lock.json` is committed and installs use `npm ci`. Upgrading a library to a new
  **major** version is its own feature in `FEATURES.md` (read its migration guide first);
  minor and patch updates can go with any feature, with the owner's approval.
- **Keep the local Docker deployment current** (once *README and deployment guide* is done):
  after every finished feature, rebuild and restart the app's container
  (`docker compose up -d --build`), check that it answers on a deep link (`curl` a page path:
  200), and tell the owner it is updated. The container and `npm run dev` share port 5175:
  stop the container (`docker compose stop`) before starting the dev server, and bring it back
  with `--build` once the dev server is stopped and the port is free.
- **Temporary fixes are hardcoded** with a `TEMPORARY:` comment that explains what replaces
  them and when. Environment variables are only for settings that will stay.

## Project decisions

### Stack

- **React 19 + TypeScript 7** (strict mode), built with **Vite 8** (from Vite's `react-ts`
  template). **Node 22.22+** (`package.json` `engines`; the current LTS, 26, is used).
- **Mobile app later:** a real app for Android and iPhone, the last feature of Phase 1. It waits until
  gatekeeper supports its login. Capacitor or React Native is decided when it starts: don't prepare
  the code for either before that.
- **Routing:** React Router 8 in **data mode**: one router created with
  `createBrowserRouter` outside the React tree, rendered with `RouterProvider` (from
  `react-router/dom`). Route objects, not JSX `<Routes>`. Import from `react-router`
  (`react-router-dom` no longer exists).
- **Login:** `oidc-client-ts` (see *Login*), `jwt-decode` only to read the roles for display.
- **API calls:** the browser's `fetch` through one small API module (see *API calls*). No
  axios, no data-fetching or state library unless a feature proves it necessary.
- **Styling:** plain CSS (one global file plus CSS modules where a component needs its own).
  No component library. Colors, spacing and radii are **design tokens** (CSS variables) in
  `src/index.css` (the names come from mybudget-ui; see *Colors* and *Theme*); modules use the tokens,
  never raw colors. A token, or an icon, is added only when something uses it.
- **Icons:** our own, in `src/components/Icon.tsx` (copied from mybudget-ui; 24px grid,
  thick round strokes with a soft duotone fill). Fallback `lucide-react` only if asked.
- **Tests:** Vitest + jsdom + React Testing Library (+ `user-event`, `jest-dom`) for unit
  tests; Playwright (its own Chromium) for the login flow in a real browser (`e2e/`).
  `user-event` arrives with the first form.
- **Lint:** oxlint with the `react`, `jsx-a11y` and `vitest` plugins. **Format:** Prettier.
- **Deployment:** static files, the same pattern as gatekeeper-ui (see *Deployment pattern*).
- **React Compiler:** not enabled. Reconsider only if the app gets measurably slow.

### General

- **Language:** everything in code is English (names, comments, file names). Texts shown to the user come
  from `src/i18n/en.ts` and `es.ts`, through `t()`.
- **Ports (local):** the web app runs on **exactly `http://localhost:5175`** (`strictPort: true`), because
  gatekeeper's redirect URIs and the CORS settings only accept that address. The backend runs on
  `8083`, gatekeeper on `8081`.
- **Settings** are Vite environment variables, read in one `src/config.ts` module that throws a clear
  error if one is missing: `VITE_GATEKEEPER_URL`, `VITE_CLIENT_ID` (`myhealth-web`) and `VITE_API_URL`.
  The local values are in `.env.development`. Never put a secret in a `VITE_` variable: they end up in the
  browser.
- **Folder layout** by feature, kept flat: `src/auth/`, `src/api/`, `src/i18n/`, `src/layout/`,
  `src/components/` (only shared, generic pieces), and one folder per area, such as `src/foods/`. A
  component, its CSS module and its test live side by side. `src/routes.tsx` holds every route.
- **Colors:** the main color, for buttons and links, is MidnightBlue. In the light theme it is `#191970`
  with white text on it; in the dark theme, where that is too dark to read, a lighter tone, `#9DA5F5`, with
  dark text on it. Every text/background pair, the borders of controls and the focus outline meet WCAG AA
  in both themes (4.5:1 for texts, 3:1 for borders and the outline): calculate it again when a token
  changes.
- **Theme:** always dark the first time, whatever the device prefers; light with `data-theme="light"` on
  `<html>`. Each device remembers its choice (`localStorage`, key `myhealth.theme`, only `dark` or
  `light`). `public/firstPaint.js` applies it before the first paint: a file, because the CSP forbids inline
  scripts, and not part of the app's module, which runs too late. `src/layout/theme.ts` changes it. The
  color of `--color-header` is also in `index.html` and `public/firstPaint.js`: change the three together.
- **Language:** English or Spanish. The first time the browser decides: any kind of Spanish is Spanish, everything
  else is English. The user chooses in *More*, and each device remembers it (`localStorage`, key
  `myhealth.language`, only `en` or `es`). `public/firstPaint.js` sets it in `<html lang>` before the first paint,
  and `src/i18n/language.ts` reads it once, so a change opens the page again. Dates (20/12/26) and decimals (80.5)
  are the same in both.
- **Navigation:** an icon and a text for each section, in a bar at the bottom of the phone and at the top on
  a computer (from 48rem). The five sections, in this order:

  | Section | What | Path |
  |---|---|---|
  | Today | the daily record and the balance (the home page) | `/` |
  | Plan | the weekly plan | |
  | Foods | foods and recipes | `/foods` (only the user's own foods: the USDA's search and the recipes come later) |
  | Body | weight, machine measurements, skinfolds and tape measures, each in a tab | `/body` (the weight), `/body/machines`, `/body/skinfolds`, `/body/tape-measures`, each with `/history/…` |
  | More | profile, goal, weekly comparison, strength log, theme, language, log out | `/more` |

  A section is added to `SECTIONS` (`src/layout/AppLayout.tsx`) with its first page, never before.
- **The first steps:** the loader of every page that needs a profile calls `requireProfile`
  (`src/profile/loadProfile.ts`), which opens the form that creates it, `/more/profile`, when there isn't one.
  After creating it, the app opens the weights, and after the first weight the goal, if there isn't one yet. Nothing
  forces the user to stay, and *More* never needs a profile, so they can always log out.
- **The calories of a goal belong to its type and speed** (`src/goals/GoalForm.tsx`): changing one of these removes the
  calories and the suggestion, so they are never saved with the wrong goal. The page always says that its numbers are
  estimates, not medical advice.
- **The tabs of Body** (`src/body/`): a tab shows when the user uses it (the profile) or has a history of it. Who only
  uses the weight sees no tabs. A tab without a history shows its form.
- **The values of the machines, the skinfolds and the tape are cards** (`/body/machines`, `/body/skinfolds`,
  `/body/tape-measures`): a value, or two of the same kind, with its latest number and a small chart
  (`src/charts/ChartCards.tsx`). Each one opens its own page, such as `/body/machines/history/fat`, with the big chart
  and every record (`src/charts/ValueHistory.tsx`). What there is to show is in `src/machines/measures.ts`,
  `src/skinfolds/methods.ts` and `src/tape/measures.ts`. The time (`?range=`) and the unit (`?unit=`) go in the
  address, and a record opened from a history knows the way back by `from` (`wayBack`, `src/body/sections.ts`).
- **The skinfolds and the tape share their form and their action** (`src/body/RecordForm.tsx`,
  `src/body/recordRoutes.ts`): a record is a day and a group of numbers. The waist-hip ratio is only a number: the app
  never says what it means.
- **Each skinfold method has its own card**, never one line for two: their numbers can't be compared. The form asks only
  for the folds that the user's methods need for their sex, from `GET /skinfold-methods`. A fold that only some of the
  methods need can be left empty. When editing, every saved fold is there, because the API removes what it doesn't get.
- **A machine's result is part of the weight of its day.** One form (`src/weights/WeightForm.tsx`) and one action serve
  both lists, and the address says from which one the user comes (`sectionOf`). Which fields a machine has comes from
  `GET /machines`. When the chosen machine doesn't have a value that was typed, the form says which ones it won't save,
  and keeps them in case the user goes back.
- **Foods** (`src/foods/`): the form has the label as it is printed, and the values per 100 are the API's, shown after
  saving. A food is hidden and shown again without asking first, because nothing is lost. One of the USDA changes only
  its name and its portions: the rest goes back as it came.
- **The suggested portion** of a new food (`src/foods/portionRows.ts`), "1 serving", appears when the label isn't per
  100 and follows its amount until the user changes something in it. It is saved in the language of that moment, and
  never translated later.
- **Pages without the navigation** (logged out, login failed, no access, error) use
  `src/layout/MessagePage.tsx`. The error page also offers "Log out", which works without the backend.
- **Responsive:** base styles are for the phone, and `min-width` media queries adapt them to bigger
  screens. Check every page at phone width (375 px) and at computer width.

### Login

Follow *Login flow (web apps)* and *React setup* in
`../../gatekeeper/gatekeeper-be/INTEGRATION.md`, as gatekeeper-ui does (`src/auth/`):

- One `UserManager` (`oidc-client-ts`): authority = gatekeeper's issuer, client id
  `myhealth-web`, `redirect_uri` `<origin>/callback`, `post_logout_redirect_uri` `<origin>/`,
  scope `openid profile email`, `automaticSilentRenew: true`, `revokeTokensOnSignout: true`.
- **Tokens only in memory** (`InMemoryWebStorage`), never `localStorage` or `sessionStorage`.
  After a page reload, `signinRedirect()` again: gatekeeper's session brings the user back
  without the password.
- **Silent renewal uses the refresh token** (rotated on every use): no iframe, no
  `silent_redirect_uri`. If the renewal fails, the user is logged out (the "logged out" page
  with a login button).
- Every route except `/callback` needs a logged-in user: a router **middleware**
  (`requireLogin`) sends an anonymous visitor to `signinRedirect({ state: path })`. The
  callback returns to that path only after `safeReturnPath` checks it is a path inside the
  app: the state must never become an open redirect.
- **A login that fails** (gatekeeper unreachable, an error on `/callback`) shows "login failed"
  (`LoginFailedPage`). "Try again" (`OpenAgainButton`) opens the page again, so `requireLogin` starts a
  new login; from `/callback` it opens the home page, because a code works only once. The app never
  retries by itself.
- **The `USER` role:** the UI checks the access token's `roles` contains `USER` (decoded with
  `jwt-decode`, **only for display**) and otherwise shows "no access" with a logout button.
  The backend enforces it (`403 auth.forbidden`); on a `403` never send the user to log in
  again (it would loop). A user without a grant stays on gatekeeper's "waiting for access"
  page and never comes back to the callback.
- Logout: `signoutRedirect()` (revokes the refresh token, then ends gatekeeper's session).
- The user's name and email come from the ID token (`user.profile`): the backend doesn't have
  them. Send the backend the **access token**, never the ID token.

### API calls

- One `api` module wraps `fetch`: base URL `${VITE_API_URL}/api/v1`, adds
  `Authorization: Bearer <access token>` and an `X-Request-Id` (a `crypto.randomUUID()` per
  request), sends and reads JSON, and turns every error into one `ApiError` (status, `code`,
  `args`, field `errors`, `requestId`).
- On `401`: renew the login once (`renewLogin`, one renewal shared by calls at the same time, because a
  refresh token works only once) and repeat the request. If the renewal fails, `signinRedirect()`. If it
  works but the new token is refused too, it is an error like any other (`ErrorPage`), never a new login:
  gatekeeper's open session would bring the user back at once, and it would never end.
- On `403` (`auth.forbidden`): show "no access", never a new login.
- When the backend can't be reached, the `ApiError` has status `0` and the code `network.unavailable`,
  which is ours.
- **Updates send back the `version`** they loaded. On `409` (`conflict.version`, `conflict.data`): tell
  the user the data changed, reload it and let them retry.
- No `Idempotency-Key` and no file uploads: this backend doesn't use them. The same request sent twice gets
  a `409 conflict.data`.
- Paged lists send `page`, `size` (max 100), `sort` and filters as query parameters and read
  `{ content, page: { size, number, totalElements, totalPages } }`.
- The UI **doesn't second-guess** the backend's rules: it shows what the API returns and lets the API
  refuse; it may disable or hide an action the API will surely refuse, as a convenience.

### Dates

- A day is `YYYY-MM-DD` with no time zone: never pass it through `new Date()`, because it can shift.
  `formatDate` shows it as dd/mm/yy everywhere, also in the API's errors; only `<input type="date">` uses the
  device's format. The arithmetic with days is in `src/components/days.ts`.
- **Today is the day of the user's device,** as the API asks; it accepts any day that has already started somewhere
  in the world. In a component, `useToday`.
- Timestamps are UTC: show them in the browser's time zone.

### Errors and translation

- The backend writes English only; **the UI translates every message by its `code`**
  (`food.notFound`, `goal.targetTooLow`, field codes `NotBlank`, `Size`, `Digits`
  with `args`), never by parsing `detail`. `detail` is only a fallback for an unknown code
  (also logged to the console with the code).
- Translations: one plain TypeScript object per language in `src/i18n/` (key → message with
  `{arg}` placeholders) and one small `t(key, args)` function. No i18n library. Every error
  code and field rule in the API contract's tables has a message, checked by a unit test that reads
  `docs/myhealth-api.md`. The texts are in simple words and tell the user what to do.
- Field errors (`request.validation`) are shown next to their field.
- Every error message shown includes the **request id** ("Error id: …") for support.
- User data (the names of foods and exercises) is never translated.
- **Every text goes in both languages**, `src/i18n/en.ts` and `es.ts`, in the same change: a missing one doesn't
  compile. The Spanish is neutral Latin American, with "tú" ("Escribe tu peso") and words as simple as the English
  ones; avoid words that change between a man and a woman ("sentado"). Never write a text in the component.
- **A sentence is one whole text.** Never build it from pieces, or change its letters to lowercase: the order, the
  gender and the plural are different in each language. Joining is fine only for lists ("Fat: 20 %; Water: 40 L") and
  for complete sentences.

### Security rules

- Never log tokens or the `Authorization` header (not even with `console.debug`).
  Login errors are logged with `logError`, never as an object: an `ErrorResponse` of `oidc-client-ts`
  carries the request it sent, with the refresh token or the login code.
- Render user data only through React's escaping; never `dangerouslySetInnerHTML`.
- Permanent deletes always ask for confirmation first.

## React best practices

The same as gatekeeper-ui's (based on the official React docs, React Router's data mode and
Testing Library's guidance). The linter enforces part of it; the rest is reviewed by hand.

### Components

- **Function components only**, one exported component per file, file named after it in
  PascalCase (`FoodList.tsx`); hooks in `useSomething.ts`. Named exports, no default exports.
- **Components and hooks are pure:** no side effects while rendering (no API calls, no
  `Math.random()` or `Date.now()` that changes the output, no writing outside the component).
- **Never mutate** props, state, or anything passed to JSX (`{ ...food, name }`, `map`,
  `filter`, `toSorted`, `toSpliced`).
- **Rules of Hooks:** only at the top level of a component or custom hook. Never call a
  component as a function.
- **Props:** typed with `type FoodRowProps = { ... }` next to the component; no `React.FC`.
- **Keys:** stable ids from the data (`food.id`), never the array index
  for lists that can change.
- **Small and focused:** split a component when it does two things. Extract a shared component
  only at its second real use.
- `StrictMode` stays on.

### State

- **The least state possible:** compute what can be computed from props or other state
  (display only: the calculations are the backend's).
- **One `status`** instead of several booleans (`'idle' | 'saving' | 'saved' | 'error'`).
- **Store ids, not copies** of objects that live elsewhere; keep state flat.
- **Keep state where it's used.** **Context only for app-wide values** (the logged-in user,
  the `UserManager`), never as a general store.
- **The URL is state:** list filters, sorting and paging live in the query string
  (`useSearchParams`).
- **Reset a component's state** with a `key`, not with an effect.

### Effects

- **Effects are an escape hatch** to synchronize with something outside React. Derived data →
  compute while rendering; user actions → event handlers; external stores →
  `useSyncExternalStore`.
- Every effect that subscribes, starts a timer or a request **returns a cleanup**.
- Dependency arrays are complete (`react/exhaustive-deps` is an error): never silence it.

### Data loading and saving

- **Route `loader`s load a page's data** and **route `action`s save it**, not `useEffect` +
  `fetch`. Loaders and actions call the `api` module.
- Pending state from the router (`useNavigation`, `useFetcher().state`): **disable submit
  buttons while saving** (no double submits).
- Forms use the router's `<Form method="post">` (or `fetcher.Form` for actions that stay on
  the page, like confirming a planned meal in the day) and read `FormData` in the
  action.
- **While loading**, errors a page can't handle (404, any 5xx) go to the route's `errorElement`.
- **While saving**, errors the user can fix (validation, 409, 422) and a server that failed (unreachable, any
  5xx) are returned by the action and shown in the form, which keeps what the user typed. The failed save may
  have reached the database: then trying again ends in a `409` or in "it already exists", and the form says
  that it is already saved.
- **`ErrorPage` is the `errorElement` of every page** and chooses by the error: a `LoginError` (the login
  can't start) shows "login failed", a session that ended "logged out", a `403` "no access", and anything
  else the translated message with "Try again", which loads the same page again. An address without a page
  shows `NotFoundPage`.
- **The pattern every page follows** (as in mybudget-ui):
  - Loaders call `api.get<T>(path, { query, signal: request.signal })` and return the data; an
    `ApiError` they throw goes to the route's `errorElement` (`ErrorPage`).
  - Actions wrap the call in `runAction`, which returns `{ status: 'saved', data }` or
    `{ status: 'error', error }` for the errors shown in the form (`0` unreachable, `400`,
    `409`, `422`, `5xx`) and throws the rest to the `errorElement`.
  - The form uses a `useFetcher`, whose `data` is the `ActionResult`, and the pieces of *Forms*. The route has
    `shouldRevalidate: reloadAfterAction`: without it, a server that failed would also fail to load the page's
    data again, and the error page would replace the form and what the user typed.
- **Messages after a redirect go in the URL** (`/body?done=saved`), shown in an
  `<output>`. No flash state.
- **List filters:** a `<search>` with a form that changes the address (`src/foods/FoodSearch.tsx`); a `<select>` or a
  checkbox applies as soon as it changes, text filters wait for the Search button; the default value is left out of
  the URL; changing a filter goes back to page 1.
- **Save is enabled only after a change:** compare the form's values with the loaded ones as a
  string key (`JSON.stringify`), because revalidation gives new objects.

### Performance

- **No `useMemo`, `useCallback` or `memo` by default.** Only for a problem measured with the
  React DevTools Profiler, with a comment saying why.
- Split code per route (`lazy`) only if the bundle gets big.

### TypeScript

- `strict` stays on. **No `any`:** use `unknown` and narrow it. No `as` casts or `!` to
  silence errors, except `document.getElementById('root')!`.
- API types (`Food`, `Page<T>`, `ProblemDetails`) are written by hand from the API contract, in the
  feature folder that owns them (`foods/types.ts`), matching the JSON exactly (camelCase, dates as ISO
  strings).
- Fixed value sets as union types (`'LOSE' | 'MAINTAIN' | 'GAIN'`), not `enum`
  (`erasableSyntaxOnly` is on). `import type` for types only (`verbatimModuleSyntax`).

### Forms

- Native elements: every input has a `<label>` and a `name`; the right `type`. Decimal numbers
  are `type="text"` with `inputMode="decimal"` (never `type="number"`: it turns the value into a
  float and depends on the locale).
- **The shared pieces** are in `src/components/`: `Field` and `ChoiceField` (label, hint and the API's error),
  `SaveButton`, `ErrorMessage`, `SavedMessage` (takes the focus), `useFocusError` (moves the focus to the first
  error), `UnsavedChanges` (asks before leaving), `useEdits` (the state of the form) and `formErrors.ts` (where each
  error goes, also the ones that are about a field but come without it). `CheckboxesField` is for any number of answers,
  and `AskFirst` for the card of something that can't be undone. `src/weights/WeightForm.tsx` shows how
  they work together.
- **The state of a form is only what the user changed.** The other fields show the loaded data, so after a `409`
  the page loads the latest data and nothing the user typed is lost.
- **A day that is already taken** opens with what was typed (`typedFrom`): it travels in the `state` of the link,
  never in the address, and the form that opens starts with it, still to save.
- A decimal can be typed with a point or a comma: `toNumber` reads both.
- An edit sends back, as they came, the fields the form doesn't show.
- Simple checks with HTML attributes that match the API's limits (such as `maxLength`); **the API is the authority** and its field errors are always shown.
- After a successful save, show a short confirmation and move the focus sensibly.

### Accessibility

- Semantic HTML: `<button>` for actions, `<Link>` for navigation, `<table>` for tabular data,
  one `<h1>` per page and headings in order, `<main>`/`<nav>`/`<header>` landmarks.
- Questions before something is lost use `ConfirmDialog` (the native `<dialog>`). Only React closes it, when it
  leaves the page: closed by the browser, it stayed some milliseconds on the page, and a press in between was lost.
- The focus is always visible; nothing works only with the mouse; **color is never the only
  signal** ("above your target" is written, not only shown in red).
- The `jsx-a11y` lint rules stay on.

### Page standards

- **Every page below a list** starts with a `BackLink` ("← Back to …") that keeps the list's
  filters, sorting and page (the link's `state` is `listState(params)`).
- **A page opens at its top,** and the back button goes back to where the user was (`ScrollRestoration`). The links
  of a list's pages open at its heading.
- **Charts** are our own SVG (`src/charts/HistoryChart.tsx`, and `ChartCard` for the small one, with `loadHistory` for
  the data and `RangeLinks`), with one line or two that share the axis, the second one dashed: horizontal positions in
  percentages, so the texts keep their size at any width, and no `style` attributes, which the CSP forbids. They draw
  what the API gives, without calculating, and a caption and a table say the same as the drawing. The line joins the
  results that have the value: a missing one has no point and is never 0, and the list shows "–". A dashed line and
  the caption mark where the source changes, such as the machine.
- **Every page names the browser tab** with React's `<title>` and `pageTitle(...)`
  ("Rice · Foods · myhealth").
- **Shared page styles** in `src/components/Page.module.css`: each section of a detail page is
  a `card`; risky actions (close, delete) go last in their own card, with a `danger` button,
  each behind a `ConfirmDialog` that says what will happen. Statuses are a `Badge` whose text
  says the status.
- **Icons are decorative:** `aria-hidden`, always next to text that says the same thing.
- **Order of a detail page:** back link, `<h1>` (with "(closed)" next to the name), the
  redirect message, the details (`<dl>`), the edit sections, related lists, the risky actions
  last.
- **"New …" links** look like the primary button, next to the heading of their list; hidden
  when the API would refuse (e.g. something closed).

### Testing

- Unit tests (Vitest + React Testing Library) for every module with logic: the API module,
  error translation, loaders and actions, forms and pages (with `fetch`
  mocked; no real backend). Components with no logic don't need their own test.
- **Test what the user sees and does**: query by role first, then label, then text;
  `getByTestId` only when nothing else works. `userEvent.setup()` for interactions;
  `findBy…` for async; `queryBy…` to check absence.
- Mock at the network boundary (`fetch`). Pages under test are rendered in a memory router
  (`createMemoryRouter`) with their real loaders and actions. No snapshot tests.
- **Test setup** (`src/test/setup.ts`): Vitest globals are off, so it calls `cleanup()` itself
  and restores mocks; it also logs the user out between tests. The first `<dialog>` adds
  `showModal()`/`close()` to jsdom (as gatekeeper-ui's does). `src/test/auth.ts` logs in a fake user.
- **Browser checks** (Playwright, its own Chromium with no profile, never the owner's browser)
  for login, logout and the main flows, against the locally running gatekeeper and backend.
  Credentials only from environment variables (`E2E_USER_EMAIL`, `E2E_USER_PASSWORD`), traces
  off, `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost`. The owner runs
  `npm run e2e`.

## Pitfalls already hit (in the other web apps)

Check for them before debugging from scratch.

- **A fetcher's result disappears after saving:** a `useFetcher({ key })` in a component that
  gets a new `key` (or unmounts) loses its `data`. Key only the inner form.
- **"Changed" state comes back after an error:** revalidation replaces the loaded objects;
  compare a string key of the values instead.
- **A heading's accessible name is missing a space:** render the space outside the span:
  `{name}{' '}<span>(closed)</span>`.
- **A label is found twice:** a section heading with the same text as a field's label makes
  queries ambiguous. Name the section by what it does ("Rename").
- **Styles leaking between pages:** a plain element selector in a CSS module is global. Use
  classes in modules; element styles belong in `index.css`.
- **Flaky page tests:** after a navigation, wrap DOM checks in `await vi.waitFor(() => …)` (or
  use `findBy…`). Run the suite several times after adding such tests.
- **Tests break when a page loads one more thing:** the `fetch` mock answers only the paths it
  knows; add the new endpoint to every test of that page.
- **The same text twice in the DOM:** a closed `<dialog>` still holds its text.
- **A Docker build that should fail passes:** chain `RUN` checks with `&&`, not `;`.
- **oxlint `consistent-function-scoping`:** a function inside a component that uses nothing
  from it must move to module level.
- **Intermittent "Vitest failed to find the current suite"** on the first run after many file
  changes; the next run passes (suspects: `node_modules/.vite` caches, an orphaned dev server).

## Deployment pattern

The same as gatekeeper-ui's (its files are the reference):

- **Static files only**, built with the settings as **build arguments** (`VITE_*`); the build
  fails if one is missing, and `config.ts` also stops the app at startup.
- **`Dockerfile`, two stages:** `node:<LTS>-alpine` runs `npm ci` and `npm run build`; then
  `nginxinc/nginx-unprivileged:stable-alpine` (non-root, port 8080) serves `dist/`.
- **`nginx/default.conf.template`:** SPA fallback to `index.html`; `index.html` `no-cache`,
  `assets/*` cached a year; security headers in every `location`: CSP (`default-src 'self'`,
  `connect-src 'self' <gatekeeper> <myhealth API>`, `img-src 'self' data:`,
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`),
  `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`,
  `Permissions-Policy`. No inline scripts or styles.
- **`compose.yaml`:** runs the image on `127.0.0.1:5175` (the same address as the dev server,
  so the registration and CORS work unchanged).
- **HTTPS** is the host's or reverse proxy's job.

## Local tooling (Windows)

- **Stopping the dev server** leaves a `node` process holding the port. After stopping it,
  check `Get-NetTCPConnection -LocalPort 5175 -State Listen`, `Stop-Process` its owner and
  confirm the port is free. Check the port is free before starting too. Claude starts and
  stops the dev server for the owner's browser checks.
- **Running the backend locally:** `docker compose up -d --build` in
  `../../gatekeeper/gatekeeper-be`, then in `../myhealth-be` (API on `http://localhost:8083`).
- **PR descriptions:** `gh pr create --body-file <file>` (multi-line `--body` breaks in
  PowerShell).
- **No Python** on this machine: helper scripts in Node (`.mjs` in
  the owner's temporary folder, never in the repository).

## Finishing a feature

1. `npm run lint`, `npm run format:check`, `npm run test` and `npm run build` pass.
2. Run the app (`npm run dev`) against the local gatekeeper and backend and check the feature
   in the browser, including the error cases (validation, 409, 422, 403). Delete any test
   data afterwards.
3. Update [README.md](README.md) (*Deploy*) if the feature adds a setting or a registration.
4. Use the `web-design-guidelines` skill on the changed pages. Our rules win when they conflict.
5. Mark the feature `[x]` in [FEATURES.md](FEATURES.md).
6. Once the deployment exists: update the local Docker deployment and tell the owner.
