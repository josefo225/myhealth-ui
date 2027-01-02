# Features

Work on one feature at a time, in the order listed. A new idea goes into Phase 2 (or into Phase 1
only if its goal can't be met without it) and waits for its turn.

Status: `[ ]` todo · `[~]` in progress · `[x]` done

Each feature starts with its own questions (Grill Me). The pages need their backend feature first: see
[myhealth-be's FEATURES.md](https://github.com/josefo225/myhealth-be/blob/main/FEATURES.md).

## Phase 1: does the diet need a change?

The goal: from the phone or the computer, plan and record the meals and the exercise, and see each week,
together with the weight, if the diet needs a change.

- [x] **Project setup:** Vite, React and TypeScript (strict) on port `5175`, with one page that shows the
      app's name. oxlint, Prettier and Vitest, with the first test. Automatic tests on GitHub. The
      documents of the repository.
- [x] **Register the app in gatekeeper (local):** data, not code. The application `myhealth`, the client
      `myhealth-web` (redirect `http://localhost:5175/callback`, post-logout `http://localhost:5175/`,
      scopes `openid profile email`) and the owner's access with the role `USER`. Needs
      `http://localhost:5175` in the allowed origins of gatekeeper and of the backend, each changed in
      its own session.
- [x] **Login and logout:** through gatekeeper's page, with the tokens only in memory, a "no access" page
      and a browser check.
- [x] **API module and errors:** one module for every call, and every error translated by its code. The
      texts are in English, ready to be translated.
- [x] **Layout and navigation:** phone first, and comfortable on the computer. Dark and light themes, with
      MidnightBlue as the main color.
- [x] **Profile, goal and weight:** the user's data, the goal, the suggested calorie target (which can be
      changed) and the weight over time.
- [x] **Machine measurements:** the values that InBody, SmartBody or another machine printed, recorded with
      the weight of the day, and their history.
- [x] **Skinfolds:** recorded by date, with the body fat that each method of the user gives and its history.
- [x] **Tape measures:** 13 measures of the body in centimeters, recorded by date, and their history.
- [x] **Foods, the user's own:** as their labels are printed, with their portions, a search by name, and hiding the
      ones that aren't used any more.
- [ ] **Foods of the USDA:** search in its database, and save them in the user's list.
- [ ] **Recipes:** a dish made of several foods, with its number of servings.
- [ ] **Exercises:** the exercises the user does.
- [ ] **Weekly plan:** the meals and exercises of each day of the week.
- [ ] **Daily record:** confirm, change, skip or add. The page used most, so it must be quick on a phone.
- [ ] **Daily balance and weekly comparison:** calories in and out, the week's averages, the change in
      weight and the result against the goal.
- [ ] **Strength log:** the sets, repetitions and kilos of a strength session, and their history.
- [x] **Spanish:** the second language of the app, with all its texts and errors. The browser's language decides the
      first time, and the user can change it in *More*. The choice is saved on the device.
- [ ] **README and deployment guide:** the production image (nginx), its settings and the steps to deploy.
- [ ] **Mobile app, login and pages:** the same features as the web app, on Android and iPhone. Needs
      gatekeeper's mobile login first.

## Phase 2: extras

In any order the owner chooses.

- [ ] **Water**
- [ ] **Sleep**
- [ ] **Medicines**
- [ ] **Photos** of the meals
- [ ] **Reminders**
- [ ] **Watches and other apps**
- [ ] **Packaged products:** by barcode, with the phone's camera.
